import express from "express";
import rateLimit from "express-rate-limit";
import { getMailer } from "../utils/mailer.js";
import D1MoonComment from "../models/D1MoonComment.js";

const router = express.Router();

const commentLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

function normalizeText(value) {
  return String(value || "").trim();
}

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;

function formatCommentDoc(doc) {
  return {
    id: String(doc._id),
    text: doc.comment,
    email: doc.email || "Anonymous",
    moonTag: [normalizeText(doc.moonSign), normalizeText(doc.moonHouse) ? `House ${normalizeText(doc.moonHouse)}` : ""]
      .filter(Boolean)
      .join(" • "),
    createdAt: doc.createdAt,
    likes: Number(doc.likes || 0),
    replies: Array.isArray(doc.replies)
      ? doc.replies.map((reply) => ({
          id: String(reply._id),
          author: normalizeText(reply.author) || "Anonymous",
          text: reply.text,
          createdAt: reply.createdAt,
          likes: Number(reply.likes || 0),
        }))
      : [],
  };
}

router.get("/", async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 200);
    const comments = await D1MoonComment.find({})
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return res.json({
      comments: comments.map(formatCommentDoc),
    });
  } catch (err) {
    return next(err);
  }
});

router.post("/", commentLimiter, async (req, res, next) => {
  try {
    const {
      comment,
      moonHouse,
      moonSign,
      ascSign,
      birthDate,
      birthTime,
      birthPlace,
      email,
      honeypot,
    } = req.body || {};

    if (normalizeText(honeypot)) {
      return res.status(204).end();
    }

    const cleanComment = normalizeText(comment);
    const cleanEmail = normalizeText(email);
    if (!cleanComment) {
      return res.status(400).json({ message: "Please write a comment before sending." });
    }
    if (cleanComment.length < 10) {
      return res.status(400).json({ message: "Please add a little more detail (10+ characters)." });
    }

    const savedComment = await D1MoonComment.create({
      comment: cleanComment,
      email: cleanEmail || undefined,
      moonHouse: normalizeText(moonHouse) || undefined,
      moonSign: normalizeText(moonSign) || undefined,
      ascSign: normalizeText(ascSign) || undefined,
      birthDate: normalizeText(birthDate) || undefined,
      birthTime: normalizeText(birthTime) || undefined,
      birthPlace: normalizeText(birthPlace) || undefined,
      meta: {
        ip: req.ip,
        userAgent: req.get("user-agent") || undefined,
        referer: req.get("referer") || undefined,
      },
    });

    try {
      const mailer = getMailer();
      const from = mailer.defaultFrom;
      const to = "himanshu@aheadterra.com";

      const subject = "New D1 Moon comment";
      const text = [
        "New D1 Moon comment:",
        "",
        `Moon house: ${normalizeText(moonHouse) || "(not provided)"}`,
        `Moon sign: ${normalizeText(moonSign) || "(not provided)"}`,
        `Ascendant sign: ${normalizeText(ascSign) || "(not provided)"}`,
        birthDate ? `Birth date: ${normalizeText(birthDate)}` : null,
        birthTime ? `Birth time: ${normalizeText(birthTime)}` : null,
        birthPlace ? `Birth place: ${normalizeText(birthPlace)}` : null,
        cleanEmail ? `Email: ${cleanEmail}` : null,
        "",
        `Comment: ${cleanComment}`,
      ].filter(Boolean).join("\n");

      const html = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1f2a44;">
        <h2 style="margin: 0 0 12px 0;">New D1 Moon comment</h2>
        <table cellpadding="6" cellspacing="0" border="0" style="border-collapse: collapse; width: 100%; max-width: 680px;">
          <tr><td style="font-weight: 700; width: 160px;">Moon house</td><td>${normalizeText(moonHouse) || "(not provided)"}</td></tr>
          <tr><td style="font-weight: 700;">Moon sign</td><td>${normalizeText(moonSign) || "(not provided)"}</td></tr>
          <tr><td style="font-weight: 700;">Ascendant sign</td><td>${normalizeText(ascSign) || "(not provided)"}</td></tr>
          ${birthDate ? `<tr><td style="font-weight: 700;">Birth date</td><td>${normalizeText(birthDate)}</td></tr>` : ""}
          ${birthTime ? `<tr><td style="font-weight: 700;">Birth time</td><td>${normalizeText(birthTime)}</td></tr>` : ""}
          ${birthPlace ? `<tr><td style="font-weight: 700;">Birth place</td><td>${normalizeText(birthPlace)}</td></tr>` : ""}
          ${cleanEmail ? `<tr><td style="font-weight: 700;">Email</td><td>${cleanEmail}</td></tr>` : ""}
        </table>
        <div style="margin-top: 14px;">
          <div style="font-weight: 700; margin-bottom: 6px;">Comment</div>
          <div style="white-space: pre-wrap; background: #f5f5f5; padding: 10px 12px; border-radius: 8px; border: 1px solid #d1d9de;">${cleanComment}</div>
        </div>
      </div>
    `;

      await mailer.sendMail({
        from,
        to,
        subject,
        text,
        html,
        ...(cleanEmail && emailRegex.test(cleanEmail) ? { replyTo: cleanEmail } : {}),
      });
    } catch (mailErr) {
      console.error("D1 moon comment email failed", { message: mailErr?.message });
    }

    return res.status(201).json({
      message: "Thanks! Your comment was sent.",
      comment: formatCommentDoc(savedComment),
    });
  } catch (err) {
    return next(err);
  }
});

router.post("/:commentId/replies", commentLimiter, async (req, res, next) => {
  try {
    const cleanText = normalizeText(req.body?.text);
    const cleanAuthor = normalizeText(req.body?.author) || "Anonymous";

    if (!cleanText) {
      return res.status(400).json({ message: "Please write a reply." });
    }
    if (cleanText.length < 2) {
      return res.status(400).json({ message: "Please add at least 2 characters in your reply." });
    }

    const comment = await D1MoonComment.findById(req.params.commentId);
    if (!comment) {
      return res.status(404).json({ message: "Comment not found." });
    }

    comment.replies.push({
      author: cleanAuthor,
      text: cleanText,
      likes: 0,
    });
    await comment.save();

    const addedReply = comment.replies[comment.replies.length - 1];

    return res.status(201).json({
      message: "Reply posted.",
      reply: {
        id: String(addedReply._id),
        author: cleanAuthor,
        text: addedReply.text,
        createdAt: addedReply.createdAt,
        likes: Number(addedReply.likes || 0),
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.post("/:commentId/like", commentLimiter, async (req, res, next) => {
  try {
    const liked = Boolean(req.body?.liked);
    const comment = await D1MoonComment.findById(req.params.commentId);
    if (!comment) {
      return res.status(404).json({ message: "Comment not found." });
    }

    comment.likes = liked ? comment.likes + 1 : Math.max(0, (comment.likes || 0) - 1);
    await comment.save();

    return res.json({ likes: Number(comment.likes || 0) });
  } catch (err) {
    return next(err);
  }
});

router.post("/:commentId/replies/:replyId/like", commentLimiter, async (req, res, next) => {
  try {
    const liked = Boolean(req.body?.liked);
    const comment = await D1MoonComment.findById(req.params.commentId);
    if (!comment) {
      return res.status(404).json({ message: "Comment not found." });
    }

    const reply = comment.replies.id(req.params.replyId);
    if (!reply) {
      return res.status(404).json({ message: "Reply not found." });
    }

    reply.likes = liked ? reply.likes + 1 : Math.max(0, (reply.likes || 0) - 1);
    await comment.save();

    return res.json({ likes: Number(reply.likes || 0) });
  } catch (err) {
    return next(err);
  }
});

export default router;