import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import User from "../../models/user.model.js";
import dotenv from 'dotenv';

export const loginController = async (req, res) => {
  try {
    const {
      username,
      password
    } = req.body;

    // 1. find user (FIXED)
    const user = await User.findOne({
      where: {
        username
      }
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    // 2. check password
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid password"
      });
    }

    // 3. generate JWT
    const token = jwt.sign({
        id: user.id,
        username: user.username,
        role: user.role
      },
      process.env.JWT_SECRET, {
        expiresIn: "1d"
      }
    );

    return res.json({
      message: "Login successful",
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        token,
      },
    });

  } catch (error) {
    return res.status(500).json({
      message: "Server error"
    });
  }
};