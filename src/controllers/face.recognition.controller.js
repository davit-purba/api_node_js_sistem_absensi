import dotenv from "dotenv";
import axios from "axios";
import multer from "multer";
import fs from "fs";
import path from "path";
import FormData from "form-data";
import sharp from "sharp";
import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";
import VectorFace from "../../models/vector_face.model.js";

dotenv.config();

const URL_PYTHON_SERVER = process.env.URL_PYTHON_SERVER
export const registerFaceRecognition = async (req, res) => {
    try {
        // ======================
        // VALIDATION
        // ======================
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Image required",
            });
        }

        const userId = req.body.userId;

        if (!userId) {
            return res.status(400).json({
                success: false,
                message: "userId required",
            });
        }

        // ======================
        // SEND IMAGE TO AI SERVER
        // ======================
        const formData = new FormData();

        formData.append(
            "image",
            fs.createReadStream(req.file.path)
        );

        const response = await axios.post(
            `${URL_PYTHON_SERVER}/register`,
            formData,
            {
                headers: formData.getHeaders(),
            }
        );

        // ======================
        // SAVE VECTOR TO DATABASE
        // ======================
        const result = await VectorFace.create({
            userId,
            vector: response.data.embedding,
        });

        // ======================
        // REMOVE TEMP FILE
        // ======================
        if (
            req.file &&
            fs.existsSync(req.file.path)
        ) {
            fs.unlinkSync(req.file.path);
        }

        // ======================
        // SUCCESS RESPONSE
        // ======================
        return res.status(201).json({
            success: true,
            message: "Face registered successfully",
            data: {
                userId: result.userId,
            },
        });

    } catch (err) {
        // ======================
        // CLEANUP FILE
        // ======================
        if (
            req.file &&
            fs.existsSync(req.file.path)
        ) {
            fs.unlinkSync(req.file.path);
        }

        console.error(
            "Register Error:",
            err.message
        );

        return res.status(500).json({
            success: false,
            message:
                err.message ||
                "Internal server error",
        });
    }
};

export const verifyFaceRecognition = async (req, res) => {
    try {
        // ======================
        // VALIDATION
        // ======================
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Image required",
            });
        }

        const userId = req.body.userId;

        if (!userId) {
            return res.status(400).json({
                success: false,
                message: "userId required",
            });
        }
        // ======================
        // GET USER VECTOR
        // ======================
        const user = await VectorFace.findOne({
            where: {
                userId,
            },
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User vector not found",
            });
        }

        // ======================
        // SEND TO AI SERVER
        // ======================
        const formData = new FormData();

        formData.append("userId", userId);

        formData.append(
            "image",
            fs.createReadStream(req.file.path)
        );

        formData.append(
            "vectorFaceUserDatabase",
            JSON.stringify(user.vector)
        );

        const aiResponse = await axios.post(
            `${URL_PYTHON_SERVER}/verify`,
            formData,
            {
                headers: formData.getHeaders(),
                timeout: 30000,
            }
        );

        // ======================
        // REMOVE TEMP FILE
        // ======================
        if (
            req.file &&
            fs.existsSync(req.file.path)
        ) {
            fs.unlinkSync(req.file.path);
        }

        const imageBase64 =
            aiResponse.data?.image;

        let imageUrl = null;

        // ======================
        // SAVE RESULT IMAGE
        // ======================
        if (imageBase64) {
            const year = String(
                new Date().getFullYear()
            );

            const month = String(
                new Date().getMonth() + 1
            ).padStart(2, "0");

            const resultDir = path.join(
                process.cwd(),
                "private",
                "face_recognition",
                year,
                month
            );

            // create folder if not exists
            if (!fs.existsSync(resultDir)) {
                fs.mkdirSync(resultDir, {
                    recursive: true,
                });
            }

            const filename = `${randomUUID()}.png`;

            const filepath = path.join(
                resultDir,
                filename
            );

            // save image
            await sharp(
                Buffer.from(
                    imageBase64,
                    "base64"
                )
            )
                .png()
                .toFile(filepath);

            imageUrl =
                `/private/face_recognition/${year}/${month}/${filename}`;
        }

        // ======================
        // RESULT
        // ======================
        const result = {
            success:
                aiResponse.data?.success ||
                false,

            name:
                aiResponse.data?.name ||
                "unknown",

            score:
                aiResponse.data?.score || 0,

            message:
                aiResponse.data?.message ||
                null,

            type:
                aiResponse.data?.type ||
                null,

            image: imageUrl,
        };

        // ======================
        // GENERATE TOKEN
        // ======================
        const token = jwt.sign(
            {
                ...result,
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1h",
            }
        );

        // ======================
        // SUCCESS RESPONSE
        // ======================
        return res.status(200).json({
            success: true,
            data: result,
            token,
        });

    } catch (err) {
        // ======================
        // CLEANUP FILE
        // ======================
        if (
            req.file &&
            fs.existsSync(req.file.path)
        ) {
            fs.unlinkSync(req.file.path);
        }

        console.error(err);

        return res.status(500).json({
            success: false,
            message:
                err.message ||
                "Internal server error",
        });
    }
};