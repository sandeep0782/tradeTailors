import { Request, Response } from "express";
import User, { IUser } from "../models/User";
import crypto from "crypto";
import {
  sendVerificationEmail,
  sendPasswordResetEmail,
} from "../config/emailConfig";
import { response } from "../utils/responseHandler";
import { generateToken } from "../utils/generateToken";
import fs from "fs";
import path from "path";

const isProduction = process.env.NODE_ENV === "production";

export const register = async (req: Request, res: Response) => {
  try {
    const { name, email, password, agreeTerms } = req.body;
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return response(res, 400, "User already exists");
    }

    const verificationToken = crypto.randomBytes(20).toString("hex");
    const user = new User({
      name,
      email,
      password,
      agreeTerms,
      verificationToken,
    });

    await user.save();

    const result = await sendVerificationEmail(
      user.email,
      verificationToken,
      user.name,
    );

    return response(
      res,
      201,
      "Registration successful. Please check your email to verify your account.",
    );
  } catch (error) {
    console.log(error);
    return response(
      res,
      500,
      "An error occurred during registration. Please try again.",
    );
  }
};

export const registerVendor = async (req: Request, res: Response) => {
  try {
    const {
      name,
      businessName,
      email,
      phoneNumber,
      address,
      gst,
      password,
      agreeTerms,
    } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return response(res, 400, "Vendor already exists");
    }

    // let logoPath = null;

    // Handle file upload (if using multer or similar)
    // if (req.file) {
    //   const fileName = `${Date.now()}-${req.file.originalname}`;
    //   logoPath = `/uploads/logos/${fileName}`;
    //   fs.writeFileSync(path.join(process.cwd(), "public", "uploads", "logos", fileName), req.file.buffer);
    // }

    const verificationToken = crypto.randomBytes(20).toString("hex");

    const vendor = new User({
      name,
      businessName,
      email,
      phoneNumber,
      address,
      gst,
      password,
      agreeTerms,
      role: "vendor",
      verificationToken,
    });

    await vendor.save();

    await sendVerificationEmail(email, verificationToken, name);

    return response(
      res,
      201,
      "Vendor registration successful. Please check your email to verify your account.",
    );
  } catch (error) {
    console.error(error);
    return response(
      res,
      500,
      "An error occurred during registration. Please try again.",
    );
  }
};

export const verifyEmail = async (req: Request, res: Response) => {
  try {
    const { token } = req.params;
    const user = await User.findOne({ verificationToken: token });
    if (!user) {
      return response(res, 400, "Invalid or expired verification token");
    }

    user.isVerified = true;
    user.verificationToken = undefined;

    const accessToken = generateToken(user);
    res.cookie("access_token", accessToken, {
      httpOnly: true,
      sameSite: isProduction ? "none" : "lax", // cross-site in prod
      secure: isProduction, // HTTPS only in prod
      domain: isProduction ? ".mysmme.com" : undefined, // set domain in prod
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days or session
    });

    await user.save();

    return response(
      res,
      200,
      "Email verified successfully. You can now log in to your account.",
    );
  } catch (error) {
    return response(
      res,
      500,
      "An error occurred while verifying your email. Please try again.",
    );
  }
};

export const login = async (req: Request, res: Response) => {
  console.log("NODE_ENV:", process.env.NODE_ENV);
  console.log("BACKEND_URL:", process.env.BACKEND_URL);

  try {
    const { email, password, rememberMe } = req.body;
    const user = (await User.findOne({ email })) as IUser;

    if (!user) {
      return response(res, 401, "Invalid email or password");
    }

    // Check if account is locked
    if (user.lockUntil && user.lockUntil > new Date()) {
      return response(
        res,
        403,
        `Account locked. Try again after ${user.lockUntil.toLocaleTimeString()}`,
      );
    }

    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      user.loginAttempts = (user.loginAttempts || 0) + 1;

      // Lock account after 5 failed attempts
      if (user.loginAttempts >= 5) {
        user.lockUntil = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes lock
        await user.save();
        return response(
          res,
          403,
          "Account locked due to too many failed login attempts. Try again in 30 minutes.",
        );
      }

      await user.save();
      return response(res, 401, "Invalid email or password");
    }

    // Reset attempts on successful login
    user.loginAttempts = 0;
    user.lockUntil = undefined;
    await user.save();

    if (!user.isVerified) {
      return response(
        res,
        401,
        "Please verify your email before logging in. Check your inbox for the verification link.",
      );
    }

    const accessToken = generateToken(user);
    // res.cookie("access_token", accessToken, {
    //   httpOnly: true,
    //   sameSite: isProduction ? "none" : "lax", // cross-site in prod
    //   secure: isProduction, // HTTPS only in prod
    //   domain: isProduction ? ".mysmme.com" : undefined, // set domain in prod
    //   maxAge: rememberMe ? 30 * 24 * 60 * 60 * 1000 : undefined, // 30 days or session
    // });
    res.cookie("access_token", accessToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      path: "/",
      maxAge: rememberMe ? 30 * 24 * 60 * 60 * 1000 : undefined, // 30 days or session
    });

    return response(res, 200, "Login successful", {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    return response(
      res,
      500,
      "An error occurred during login. Please try again.",
    );
  }
};

// export const login = async (req: Request, res: Response) => {
//   try {
//     const { email, password, rememberMe } = req.body;
//     const user = (await User.findOne({ email })) as IUser;

//     if (!user || !(await user.comparePassword(password))) {
//       return response(res, 401, "Invalid email or password");
//     }

//     if (!user.isVerified) {
//       return response(
//         res,
//         401,
//         "Please verify your email before logging in. Check your inbox for the verification link."
//       );
//     }
//     // Use the generateToken function
//     const accessToken = generateToken(user);
//     // Set the token in the cookie
//     res.cookie("access_token", accessToken, {
//       httpOnly: true,
//       sameSite: "lax",
//       secure: false,
//       // maxAge: 24 * 60 * 60 * 1000,
//       maxAge: rememberMe
//         ? 30 * 24 * 60 * 60 * 1000 // 30 days
//         : undefined, // session cookie
//     });

//     return response(res, 200, "Login successful", {
//       user: {
//         id: user._id,
//         name: user.name,
//         email: user.email,
//         role: user.role,
//       },
//     });
//   } catch (error) {
//     return response(
//       res,
//       500,
//       "An error occurred during login. Please try again."
//     );
//   }
// };

export const forgotPassword = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return response(res, 404, "No account found with this email address");
    }

    const resetToken = crypto.randomBytes(20).toString("hex");
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = new Date(Date.now() + 3600000); // 1 hour
    await user.save();

    await sendPasswordResetEmail(user.email, resetToken, user.name);

    return response(
      res,
      200,
      "A password reset link has been sent to your email address",
    );
  } catch (error) {
    console.log(error);
    return response(
      res,
      500,
      "An error occurred while processing your request. Please try again.",
    );
  }
};

export const resetPassword = async (req: Request, res: Response) => {
  try {
    const { token } = req.params;
    const { newPassword } = req.body;
    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!user) {
      return response(res, 400, "Invalid or expired password reset token");
    }

    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    return response(
      res,
      200,
      "Your password has been successfully reset. You can now log in with your new password.",
    );
  } catch (error) {
    return response(
      res,
      500,
      "An error occurred while resetting your password. Please try again.",
    );
  }
};

export const logout = async (_: Request, res: Response) => {
  try {
    // Clear the access token cookie
    res.clearCookie("access_token", {
      httpOnly: true,
      sameSite: isProduction ? "none" : "lax", // cross-site in prod
      secure: isProduction, // HTTPS only in prod
      path: "/", // must match login
    });
    return response(res, 200, "Successfully logged out.");
  } catch (error) {
    console.error("Logout Error:", error);
    return response(
      res,
      500,
      "An error occurred while processing your request. Please try again.",
    );
  }
};

export const checkUserAuth = async (req: Request, res: Response) => {
  try {
    const userId = req?.id;
    if (!userId) {
      return response(
        res,
        400,
        "Unauthenticated! Please login before accessing the data",
      );
    }
    const user = await User.findById(userId).select(
      "-password -verificationToken -resetPasswordToken -resetPasswordExpires",
    );
    if (!user) {
      return response(res, 403, "User not found");
    }
    return response(
      res,
      201,
      "User retrieved and allowed to use bookkart",
      user,
    );
  } catch (error) {
    return response(res, 500, "Internal server error", error);
  }
};
