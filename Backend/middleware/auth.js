import jwt from "jsonwebtoken"
import userModel from "../models/user.model.js"
export const auth = async (req, res, next) => {
    try {
        // console.log(req?.cookies , "these are cookies")
        let token = req?.cookies?.accessToken



        if (!token) {
            token = req.headers.authorization;
            if (!token) {
                return res.status(401).json({
                    message: "Please Login",
                    error: true,
                    success: false
                });
            }
            if (token.startsWith("Bearer ")) {
                token = token.slice(7).trim();
            }
        }

        let data;
        try {
            data = jwt.verify(token, process.env.JWT_SECRET);
        } catch (err) {
            return res.status(401).json({
                message: "Unauthorized: Invalid or expired token",
                error: true,
                success: false
            });
        }

        if (!data || !data.userId) {
            return res.status(401).json({
                message: "Please Login",
                error: true,
                success: false
            });
        }

        await userModel.findByIdAndUpdate(data.userId, {
            $set: { lastActive: new Date() }
        });

        req.userId = data.userId;
        req.body = { ...req.body, userId: data.userId };
        next();

    } catch (error) {
        next(error)
    }
}

export const authOrAdmin = async (req, res, next) => {
    try {
        let token = req?.cookies?.accessToken || req?.cookies?.adminAccessToken;

        if (!token && req?.headers?.authorization) {
            token = req.headers.authorization.replace(/^Bearer\s+/i, "").trim();
        }
        if (!token && req?.headers?.["x-access-token"]) {
            token = req.headers["x-access-token"];
        }
        if (!token && req?.headers?.["admin-token"]) {
            token = req.headers["admin-token"];
        }

        if (!token) {
            return res.status(401).json({
                message: "Unauthorized: Please Login",
                error: true,
                success: false
            });
        }

        let data;
        try {
            data = jwt.verify(token, process.env.JWT_SECRET);
        } catch (err) {
            return res.status(401).json({
                message: "Unauthorized: Invalid or expired token",
                error: true,
                success: false
            });
        }

        if (data?.userId) {
            req.userId = data.userId;
            return next();
        }

        if (data?.adminId) {
            const adminUser = await userModel.findOne({ _id: data.adminId, role: "admin" });
            if (adminUser) {
                req.adminId = data.adminId;
                return next();
            }
        }

        return res.status(401).json({
            message: "Unauthorized: Invalid token",
            error: true,
            success: false
        });
    } catch (error) {
        next(error);
    }
}