import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import Stripe from "stripe";
import { progress } from "../services/access.js";
import { valid } from "../controllers/testController.js";
import Payment from "../models/Payment.js";
import User from "../models/User.js";
const question = {
  question: "Two plus two?",
  options: ["3", "4", "5", "6"],
  correctAnswer: 1,
};
test("progress counts unique current lessons", () => {
  assert.equal(
    progress(
      { chapters: [{ _id: "a" }, { _id: "b" }] },
      { completed: ["b", "b", "c"] },
    ),
    50,
  );
  assert.equal(progress({ chapters: [] }, { completed: [] }), 0);
});
test("question schema", () => {
  assert.ok(valid(question));
  assert.ok(!valid({ ...question, correctAnswer: 4 }));
});
test(
  "student, instructor, payment and admin workflows",
  { skip: !process.env.TEST_MONGO_URI },
  async (t) => {
    Object.assign(process.env, {
      JWT_SECRET: crypto.randomUUID(),
      STRIPE_SECRET_KEY: "sk_test_local",
      STRIPE_WEBHOOK_SECRET: crypto.randomUUID(),
    });
    const { app } = await import("../server.js");
    await mongoose.connect(process.env.TEST_MONGO_URI, {
      dbName: "test_" + crypto.randomUUID().replaceAll("-", ""),
    });
    const server = app.listen(0, "127.0.0.1");
    await new Promise((r) => server.once("listening", r));
    t.after(async () => {
      server.close();
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    });
    const base = "http://127.0.0.1:" + server.address().port + "/api/";
    async function call(
      path,
      token,
      body,
      method = body ? "POST" : "GET",
      status = 200,
    ) {
      const r = await fetch(base + path, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: "Bearer " + token } : {}),
        },
        body: JSON.stringify(body),
      });
      const text = await r.text();
      assert.equal(r.status, status, path + " " + text.slice(0, 80));
      return text.startsWith("{") || text.startsWith("[")
        ? JSON.parse(text)
        : text;
    }
    async function account(role) {
      const body = {
        name: role,
        role,
        password: "sample-password",
        email: role + "@example.com",
      };
      const { user } = await call("auth/register", null, body, "POST", 201);
      assert.ok(!user.password);
      return call("auth/login", null, body);
    }
    const { token: applicant, user: teacher } = await account("instructor");
    assert.equal(teacher.role, "student");
    assert.equal(teacher.applicationStatus, "draft");
    await call("course/create", applicant, { title: "Blocked" }, "POST", 403);
    await call("content/upload-video", applicant, {}, "POST", 403);
    await call("verification", applicant, undefined, "GET", 403);
    const admin = await User.create({
      name: "Reviewer",
      email: "reviewer@example.com",
      password: "unused-password",
      role: "admin",
    });
    const { issue } = await import("../middleware/auth.js");
    const reviewer = issue(admin);
    await call(
      "workspace/admin",
      reviewer,
      { action: "approve", id: teacher._id },
      "POST",
      400,
    );
    process.env.VERIFICATION_KEY =
      crypto.randomUUID().replaceAll("-", "") +
      crypto.randomUUID().replaceAll("-", "");
    const { default: sharp } = await import("sharp");
    const png = await sharp({
      create: { width: 60, height: 60, channels: 3, background: "blue" },
    })
      .png()
      .toBuffer();
    async function apply(file, status, token = applicant) {
      const data = new FormData();
      data.append("kind", "Degree");
      data.append("consent", "true");
      data.append(
        "document",
        new Blob([file], { type: "image/png" }),
        "test.png",
      );
      const r = await fetch(base + "verification", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
        body: data,
      });
      assert.equal(r.status, status, await r.text());
    }
    await apply("invalid", 400);
    await apply(png, 201);
    await apply(png, 409);
    await call("course/create", applicant, { title: "Blocked" }, "POST", 403);
    const reviewPath = "verification/" + teacher._id;
    await call(reviewPath, applicant, undefined, "GET", 403);
    const queue = await call("verification", reviewer);
    assert.equal(queue.length, 1);
    const accounts = "workspace/admin?view=accounts";
    const searchApplicant = accounts + "&q=instructor";
    assert.equal((await call(accounts, reviewer)).total, 1);
    assert.deepEqual(await call(searchApplicant, reviewer), {
      rows: [],
      total: 0,
    });
    assert.equal((await call("workspace/admin", reviewer)).users.length, 1);
    assert.ok(!queue[0].proof && !queue[0].submission);
    const filtered = await call(
      "verification?status=pending&q=DEGREE&page=2",
      reviewer,
    );
    assert.equal(filtered.page, 1);
    assert.equal(filtered.total, 1);
    assert.ok(!filtered.rows[0].proof && !filtered.rows[0].submission);
    assert.equal((await call("verification?q=missing", reviewer)).total, 0);
    await call("verification?status=unknown", reviewer, undefined, "GET", 400);
    await call(
      "verification?status=approved",
      applicant,
      undefined,
      "GET",
      403,
    );
    const doc = await call(reviewPath, reviewer);
    assert.match(doc.image, /^data:image\/jpeg;base64,/);
    await call(
      reviewPath,
      reviewer,
      { submission: doc.submission, decision: "reject", reason: "Unreadable" },
      "POST",
      204,
    );
    assert.equal(
      (await call(searchApplicant, reviewer)).rows[0].role,
      "student",
    );
    const rejected = (await call("verification?status=rejected", reviewer))
      .rows[0];
    assert.equal(rejected.reviewReason, "Unreadable");
    assert.equal(rejected.reviewedBy.name, "Reviewer");
    await call(reviewPath, reviewer, undefined, "GET", 404);
    assert.equal((await call("auth/me", applicant)).reviewReason, "Unreadable");
    assert.ok(!(await User.findById(teacher._id).select("+proof")).proof);
    await apply(png, 201);
    await call(
      reviewPath,
      reviewer,
      { submission: doc.submission, decision: "approve", confirmed: true },
      "POST",
      409,
    );
    assert.equal((await call(searchApplicant, reviewer)).total, 0);
    const fresh = await call(reviewPath, reviewer);
    await call(
      reviewPath,
      reviewer,
      { submission: fresh.submission, decision: "approve", confirmed: true },
      "POST",
      204,
    );
    assert.equal(
      (await call("verification?status=approved", reviewer)).total,
      1,
    );
    assert.equal(
      (await call("verification?status=rejected", reviewer)).total,
      0,
    );
    assert.equal(
      (await call(searchApplicant, reviewer)).rows[0].role,
      "instructor",
    );
    await call("auth/me", applicant, undefined, "GET", 401);
    assert.ok(!(await User.findById(teacher._id).select("+proof")).proof);
    const { token: i } = await call("auth/login", null, {
      email: teacher.email,
      password: "sample-password",
    });

    const { token: s, user: student } = await account("student");
    await apply(png, 201, s);
    await call("verification", s, undefined, "DELETE", 204);
    assert.ok(!(await User.findById(student._id).select("+proof")).proof);
    await apply(png, 201, s);
    await User.updateOne({ _id: student._id }, { submittedAt: new Date(0) });
    const { expireDocuments } = await import("../routes/verification.js");
    await expireDocuments();
    assert.equal((await call("auth/me", s)).applicationStatus, "expired");
    assert.ok(!(await User.findById(student._id).select("+proof")).proof);
    await User.updateOne({ _id: student._id }, { role: "instructor" });
    await call(
      "course/create",
      s,
      { title: "Unapproved legacy account" },
      "POST",
      403,
    );
    await User.updateOne({ _id: student._id }, { role: "student" });
    const c = await call(
      "course/create",
      i,
      { title: "Math", price: 0 },
      "POST",
      201,
    );
    const id = c._id;
    await call("workspace/admin", s, undefined, "GET", 403);
    await call("workspace/admin", i, undefined, "GET", 403);
    await call("course/update/" + id, s, { title: "Blocked" }, "PUT", 403);
    await call("workspace/course/" + id, s, undefined, "GET", 403);
    await call("analytics/instructor", null, undefined, "GET", 401);
    const { reserve, release } = await import("../services/reserve.js");
    const key = await reserve(student._id, [id]);
    await assert.rejects(reserve(student._id, [id]), { status: 409 });
    await release(key);
    assert.equal((await call("course/all")).total, 0);
    await call("course/update/" + id, i, { status: "published" }, "PUT", 400);
    let lesson = await call(
      "chapter/create",
      i,
      { courseId: id, title: "Addition" },
      "POST",
      201,
    );
    const stale = (await call("course/" + id + "?review=1", reviewer))
      .reviewToken;
    lesson = await call(
      "chapter/update/" + lesson._id,
      i,
      { description: "Introduction" },
      "PUT",
    );
    const decision = (action, token, status = 200) =>
      call(
        "workspace/admin",
        reviewer,
        { action, id, token, text: "Please revise" },
        "POST",
        status,
      );
    await decision("publish", stale, 409);
    const submitted = await call(
      "course/update/" + id,
      i,
      { status: "published" },
      "PUT",
    );
    assert.equal(submitted.status, "pending");
    await call("course/" + id, null, undefined, "GET", 404);
    const queued = await call(
      "workspace/admin?view=courses&pending=1",
      reviewer,
    );
    assert.equal(queued.total, 1);
    assert.equal(queued.rows[0].status, "pending");
    assert.ok(queued.rows[0].reviewToken);
    const preview = await call("course/" + id + "?review=1", reviewer);
    assert.equal(preview.chapters[0].description, "Introduction");
    await decision("publish", preview.reviewToken);
    await decision("publish", preview.reviewToken, 409);
    assert.equal((await call("course/all?q=Math")).total, 1);
    assert.equal(
      (await call("course/" + id)).chapters[0].description,
      undefined,
    );
    await call("payments/create-checkout-session", s, { courseId: id });
    assert.equal(
      (await call("course/" + id, s)).chapters[0].description,
      "Introduction",
    );
    await call(
      "chapter/create",
      i,
      { courseId: id, title: "Unverified" },
      "POST",
      201,
    );
    const pending = await call("course/" + id, i);
    const newLesson = pending.chapters[1];
    assert.equal(pending.chapters.length, 2);
    assert.equal(
      (await call("course/" + id + "?review=1", s)).chapters.length,
      1,
    );
    await decision("reject course", pending.reviewToken);
    assert.equal((await call("course/" + id, i)).reviewReason, "Please revise");
    assert.equal((await call("course/" + id)).chapters.length, 1);
    const path = "enrollments/progress/" + id;
    assert.deepEqual((await call("workspace", s)).certificates, []);
    await call(
      path,
      s,
      { chapter: lesson._id, complete: true, position: 7 },
      "PUT",
    );
    assert.equal((await call(path, s)).progress, 100);
    await call("chapter/delete/" + newLesson._id, i, undefined, "DELETE");
    await call(
      "chapter/update/" + lesson._id,
      i,
      { description: "Revised lesson" },
      "PUT",
    );
    const revision = await call(
      "course/update/" + id,
      i,
      { title: "Math revised" },
      "PUT",
    );
    assert.equal(revision.chapters[0].description, "Revised lesson");
    const live = await call("course/" + id, s);
    assert.equal(live.title, "Math");
    assert.equal(live.chapters[0].description, "Introduction");
    assert.equal(live.revision, undefined);
    assert.equal((await call("course/all")).courses[0].revision, undefined);
    assert.equal(
      (await call("workspace/admin?view=courses&pending=1", reviewer)).rows[0]
        .title,
      "Math revised",
    );
    await decision("publish", revision.reviewToken);
    assert.equal(
      (await call("course/" + id, s)).chapters[0].description,
      "Revised lesson",
    );
    assert.equal((await call(path, s)).progress, 100);
    const award = (await call(path, s)).award;
    assert.equal(award.student, "student");
    assert.equal(award.instructor, "instructor");
    assert.equal(award.title, "Math");
    assert.equal(award.issued, (await call(path, s)).completedAt);
    assert.deepEqual(
      (await call(path, s, { chapter: lesson._id, complete: true }, "PUT"))
        .award,
      award,
    );
    assert.deepEqual(await call("learning/verify/" + award.code), award);
    assert.equal((await call("enrollments/my", s))[0].award.code, award.code);
    assert.equal((await call("enrollments/my", s))[0].progress, 100);
    await call("reviews/add", s, { courseId: id, rating: 5, review: "Great" });
    await call("wishlist/toggle", s, { courseId: id });
    assert.equal((await call("wishlist/my", s))[0].enrolled, true);
    const legacy = await mongoose.connection.collection("courses").insertOne({
      instructor: new mongoose.Types.ObjectId(teacher._id),
      title: "Legacy",
      price: 0,
      chapters: [],
    });
    assert.equal(
      (await call("course/my-courses", i)).courses.find(
        (c) => c._id === String(legacy.insertedId),
      ).status,
      "published",
    );
    assert.equal(
      (await call("course/" + legacy.insertedId, i)).status,
      "published",
    );
    assert.equal((await call("course/all")).total, 1);
    await call("wishlist/toggle", s, { courseId: id, saved: false });
    await call("wishlist/toggle", s, { courseId: id, saved: false });
    assert.equal((await call("wishlist/my", s)).length, 0);
    const hub = "workspace/course/" + id;
    const discounts = await call(hub + "/coupons", i, {
      code: "early",
      percent: 20,
      expires: new Date(Date.now() + 86400000),
    });
    assert.equal(discounts[0].code, "EARLY");
    await call(hub, i, { kind: "question", text: JSON.stringify(question) });
    const task = await call(hub, i, { kind: "assignment", text: "Practice" });
    await call(hub, s, { kind: "submission", parent: task._id, text: "Done" });
    assert.equal((await call(hub, i)).students[0].progress, 100);
    const quiz = await call("test/start/" + id, s, {});
    assert.equal(quiz.questions[0].correctAnswer, undefined);
    assert.equal(
      (await call("test/submit/" + quiz.id, s, { answers: [1] })).passed,
      true,
    );
    assert.equal((await call("workspace", s)).tests[0].passed, true);
    const cert = (await call("workspace", s)).certificates[0].code;
    assert.ok(cert);
    assert.equal((await call("learning/verify/" + cert)).title, "Math");
    assert.equal((await call("learning/discover", s)).streak, 1);
    await call(
      hub,
      s,
      {
        kind: "live",
        text: "https://meet.jit.si/class",
        due: new Date(Date.now() + 60000),
      },
      "POST",
      400,
    );
    await call(hub, i, {
      kind: "live",
      text: "https://meet.jit.si/class",
      due: new Date(Date.now() + 60000),
    });
    assert.equal(
      (await call("analytics/instructor?days=30", i)).days.length,
      30,
    );
    const paid = await call(
      "course/create",
      i,
      { title: "Advanced math", price: 100 },
      "POST",
      201,
    );
    async function webhook(type, object) {
      const payload = JSON.stringify({ type, data: { object } });
      const signature = Stripe.webhooks.generateTestHeaderString({
        payload,
        secret: process.env.STRIPE_WEBHOOK_SECRET,
      });
      const r = await fetch(base + "payments/webhook", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "stripe-signature": signature,
        },
        body: payload,
      });
      assert.equal(r.status, 200);
    }
    const session = {
      mode: "payment",
      payment_status: "paid",
      currency: "inr",
      payment_intent: "pi_sample",
      id: "cs_sample",
      amount_subtotal: 10000,
      amount_total: 10000,
      metadata: {
        courseId: paid._id,
        studentId: student._id,
        instructorId: teacher._id,
        amount: "10000",
      },
    };
    for (let n = 0; n < 2; n++)
      await webhook("checkout.session.completed", session);
    assert.equal(await Payment.countDocuments(), 1);
    assert.equal((await call("payments/status/cs_sample", s)).ready, true);
    const totals = await call("analytics/instructor", i);
    assert.equal(totals.totalEarnings, 100);
    assert.equal(totals.totalStudents, 1);
    assert.equal(totals.totalEnrollments, 2);
    assert.equal(totals.days.at(-1).enrollments, 2);
    await webhook("charge.refunded", {
      payment_intent: "pi_sample",
      amount: 10000,
      amount_refunded: 10000,
    });
    assert.equal((await call("payments/status/cs_sample", s)).ready, false);
    const samplePayment = {
      courseId: paid._id,
      studentId: student._id,
      instructorId: teacher._id,
      status: "succeeded",
    };
    await Payment.insertMany([
      { ...samplePayment, stripePaymentIntentId: "old", amount: 49900 },
      {
        ...samplePayment,
        stripePaymentIntentId: "current",
        amount: 499,
        sessionId: "cs_current",
      },
      {
        ...samplePayment,
        stripePaymentIntentId: "large",
        amount: 49900,
        amountUnit: "rupees",
      },
      {
        ...samplePayment,
        stripePaymentIntentId: "raw",
        amount: 58900,
        raw: { amount: 58900 },
      },
      {
        ...samplePayment,
        stripePaymentIntentId: "deleted",
        courseId: new mongoose.Types.ObjectId(),
        amount: 15200,
        amountUnit: "paise",
      },
    ]);
    const history = (await call("workspace", s)).payments;
    assert.deepEqual(
      history.map((p) => p.amount).sort((a, b) => a - b),
      [100, 152, 499, 499, 589, 49900],
    );
    assert.equal(history.filter((p) => p.estimated).length, 1);
    assert.equal(history.find((p) => !p.courseId).amount, 152);
    assert.equal(
      history.some((p) => p.raw || p.stripePaymentIntentId),
      false,
    );
    await webhook("charge.refunded", {
      payment_intent: "old",
      amount: 49900,
      amount_refunded: 9950,
    });
    const stats = await call("analytics/instructor", i);
    assert.equal(stats.totalEarnings, 51539.5);
    assert.equal(
      (await call("workspace", s)).payments.reduce((n, p) => n + p.netPaise, 0),
      5153950,
    );
    await webhook("charge.refunded", {
      payment_intent: "old",
      amount: 49900,
      amount_refunded: 49900,
    });
    assert.equal((await call("analytics/instructor", i)).totalEarnings, 51140);
    const cartIds = [
      new mongoose.Types.ObjectId(),
      new mongoose.Types.ObjectId(),
    ];
    const bundle = {
      ...session,
      id: "cs_cart",
      payment_intent: "pi_cart",
      metadata: {
        studentId: student._id,
        key: "test",
        item0: [cartIds[0], teacher._id, 4000].join(":"),
        item1: [cartIds[1], teacher._id, 6000].join(":"),
      },
    };
    for (let n = 0; n < 2; n++)
      await webhook("checkout.session.completed", bundle);
    assert.equal(await Payment.countDocuments({ cartIntent: "pi_cart" }), 2);
    assert.equal((await call("payments/status/cs_cart", s)).ready, true);
    await webhook("charge.refunded", {
      payment_intent: "pi_cart",
      amount: 10000,
      amount_refunded: 10000,
    });
    assert.equal((await call("payments/status/cs_cart", s)).ready, false);
    assert.equal((await call("analytics/instructor", i)).totalEarnings, 51140);
    await User.findByIdAndUpdate(student._id, { role: "admin" });
    assert.equal((await call("workspace/admin", s)).users.length, 3);
    assert.equal(
      (await call("workspace/admin?view=accounts&q=instructor", s)).total,
      1,
    );
    assert.equal(
      (await call("workspace/admin?view=courses&page=2", s)).rows.length,
      0,
    );
  },
);
