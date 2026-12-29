
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
    service: "gmail",
    secure: true,
    port: 465,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    }
});

const sendEmail = async ({ to, subject, html, bcc }) => {
    try {
        if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
            console.warn("⚠️ Email skipped: EMAIL_USER or EMAIL_PASS not set in .env");
            return;
        }
        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to,
            subject,
            html,
            bcc
        });
        console.log(`✅ Email sent to ${to}`);
    } catch (err) {
        console.error("❌ Email sending failed:", err.message);
    }
};

export default sendEmail;
