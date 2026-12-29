// show nextjs this comp run in client only ( browser )
"use client";

//3core hooks   3.data store , 2.scroll to error box , 1.if error(sideeffect run)
import { useEffect, useRef, useState } from "react";    
import EmployeeHubLogo from "@/components/EmployeeHubLogo";
import {
  loginUser,
  resetPassword,
  sendOtp,
  signupUser,
  verifyOtp,
} from "@/services/authService";
import { isValid10DigitPhone } from "@/utils/authStorage";
// authService.js ke 4 API functions, aur authStorage.js(cell valid) import 

export default function AuthForm({ isDark, onAuthenticated }) {
  const [mode, setMode] = useState("signin"); // "signin" | "signup"     //Track login orcreate acc form show
  const [loginRole, setLoginRole] = useState("employee");   // "employee" | "admin"  // switch
  const [showPassword, setShowPassword] = useState(false);   // ... or text
  const [status, setStatus] = useState(null);   //success or error 
  const [otpStep, setOtpStep] = useState(false);   //step of signup
  const [resetOtpStep, setResetOtpStep] = useState(false);   //step for forgot
  const [resetPasswordStep, setResetPasswordStep] = useState(false);
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [forgotOptions, setForgotOptions] = useState(false);    // show forgot opt
  const [otp, setOtp] = useState("");    //4digit 
  const [loading, setLoading] = useState(false);    //loading verify otp api call
  const statusRef = useRef(null);        // scroll to error box

  const [form, setForm] = useState({
    name: "",
    email: "",
    department: "",  
    gender: "",
    phone: "",
    location: "",
    bio: "",
    avatar: "",
    uploadPhotoLater: false,
    password: "",
    confirmPassword: "",
  });


  //if error in status smoothly scroll to err msg box (locate center)
  useEffect(() => {
    if (status?.type === "error" && statusRef.current) {
      statusRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [status]);

// user type old error close 
  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (status) setStatus(null);
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setStatus(null);
    setShowPassword(false);
    setOtpStep(false);
    setResetOtpStep(false);
    setResetPasswordStep(false);
    setResetToken("");
    setNewPassword("");
    setConfirmNewPassword("");
    setForgotOptions(false);
    setOtp("");
  };

  
  const handleSendOtp = async () => {
    setLoading(true);
    setStatus(null);
    try {
      const data = await sendOtp({ email: form.email, name: form.name });
      setStatus({ type: "success", message: data.message });
      return true;
    } catch (err) {
      setStatus({
        type: "error",
        message: err.message || "Failed to send OTP.",
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (mode === "signin") {
      if (resetPasswordStep) {
        if (newPassword.length < 6) {
          setStatus({
            type: "error",
            message: "New password must be at least 6 characters.",
          });
          return;
        }
        if (newPassword !== confirmNewPassword) {
          setStatus({
            type: "error",
            message: "Passwords do not match.",
          });
          return;
        }
        setLoading(true);
        setStatus(null);
        try {
          await resetPassword({ token: resetToken, password: newPassword });
          const data = await loginUser({
            email: form.email,
            password: newPassword,
          });
          const nextUser = {
            ...data.user,
            role: loginRole === "admin" ? "Admin" : data.user.role || "Employee",
          };
          onAuthenticated(nextUser);
          setResetPasswordStep(false);
          setResetToken("");
          setNewPassword("");
          setConfirmNewPassword("");
        } catch (err) {
          setStatus({
            type: "error",
            message: err.message || "Failed to reset password.",
          });
        } finally {
          setLoading(false);
        }
        return;
      }

      if (resetOtpStep) {
        setLoading(true);
        setStatus(null);
        try {
          const data = await verifyOtp({
            email: form.email,
            otp,
            issueResetToken: true,
          });
          setResetToken(data.resetToken || "");
          setResetOtpStep(false);
          setResetPasswordStep(true);
          setOtp("");
          setStatus({
            type: "success",
            message: "OTP verified! Set your new password below.",
          });
        } catch (err) {
          setStatus({
            type: "error",
            message: err.message || "Invalid OTP.",
          });
        } finally {
          setLoading(false);
        }
        return;
      }

      if (form.password.length < 6) {
        setStatus({
          type: "error",
          message: "Password must be at least 6 characters.",
        });
        return;
      }

      setLoading(true);
      setStatus(null);
      try {
        const data = await loginUser({
          email: form.email,
          password: form.password,
        });
        const nextUser = {
          ...data.user,
          role: loginRole === "admin" ? "Admin" : data.user.role || "Employee",
        };
        onAuthenticated(nextUser);
      } catch (err) {
        setStatus({
          type: "error",
          message: err.message || "Invalid email or password.",
        });
      } finally {
        setLoading(false);
      }
      return;
    }

    // Sign Up — Step 1: Validate and send OTP
    if (!otpStep) {
      if (!isValid10DigitPhone(form.phone)) {
        setStatus({
          type: "error",
          message:
            "Please enter a valid 10-digit cell number (excluding +91).",
        });
        return;
      }

      if (!form.avatar && !form.uploadPhotoLater) {
        setStatus({
          type: "error",
          message:
            "Profile picture is mandatory. Please upload a photo or check 'Upload later'.",
        });
        return;
      }

      if (form.password !== form.confirmPassword) {
        setStatus({ type: "error", message: "Passwords do not match." });
        return;
      }

      if (form.password.length < 6) {
        setStatus({
          type: "error",
          message: "Password must be at least 6 characters.",
        });
        return;
      }

      const sent = await handleSendOtp();
      if (sent) setOtpStep(true);
      return;
    }

    // Sign Up — Step 2: Verify OTP & create account in MongoDB
    setLoading(true);
    setStatus(null);
    try {
      await verifyOtp({ email: form.email, otp });
      const signupData = await signupUser({
        name: form.name,
        email: form.email,
        password: form.password,
        department: form.department || "General",
        gender: form.gender || null,
        phone: form.phone || null,
        location: form.location || null,
        bio: form.bio || null,
        avatar: form.avatar || null,
      });
      onAuthenticated(signupData.user);
      setOtpStep(false);
      setOtp("");
    } catch (err) {
      setStatus({
        type: "error",
        message: err.message || "Signup failed.",
      });
    } finally {
      setLoading(false);
    }
  };

  const inputClass = `w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${
    isDark
      ? "bg-slate-800/70 border-white/10 text-white placeholder-slate-500"
      : "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
  }`;

  const labelClass = `block text-xs font-medium mb-1.5 ${
    isDark ? "text-slate-300" : "text-slate-700"
  }`;

  return (
    <div
      className={`w-full max-w-md rounded-3xl p-8 sm:p-10 border backdrop-blur-xl shadow-2xl transition-colors duration-300 ${
        isDark
          ? "border-white/10 bg-slate-900/70"
          : "border-slate-200 bg-white/90"
      }`}
    >
      <div className="flex flex-col items-center mb-8">
        <EmployeeHubLogo />
        <h1
          className={`mt-5 text-xl font-bold tracking-tight ${
            isDark ? "text-white" : "text-slate-900"
          }`}
        >
          {mode === "signin"
            ? loginRole === "admin"
              ? "Admin Login"
              : "Employee Login"
            : "Create Account"}
        </h1>
      </div>

      {mode === "signin" && (
        <div className="mb-5 space-y-3">
          <div
            className={`grid grid-cols-2 p-1 rounded-xl border ${
              isDark
                ? "bg-slate-800/80 border-white/10"
                : "bg-slate-100 border-slate-200"
            }`}
          >
            <button
              type="button"
              onClick={() => setLoginRole("employee")}
              className={`py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer hover:bg-[rgb(117,112,128)] hover:text-white ${
                loginRole === "employee"
                  ? "bg-[#339aa0] text-white shadow-sm"
                  : isDark
                  ? "text-slate-400"
                  : "text-slate-600"
              }`}
            >
              Employee Login
            </button>
            <button
              type="button"
              onClick={() => setLoginRole("admin")}
              className={`py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer hover:bg-[rgb(117,112,128)] hover:text-white ${
                loginRole === "admin"
                  ? "bg-[#339aa0] text-white shadow-sm"
                  : isDark
                  ? "text-slate-400"
                  : "text-slate-600"
              }`}
            >
              Admin Login
            </button>
          </div>

          <div
            className={`px-3.5 py-2.5 rounded-xl border text-xs leading-relaxed ${
              isDark
                ? "bg-slate-800/50 border-white/10 text-slate-300"
                : "bg-slate-50 border-slate-200 text-slate-600"
            }`}
          >
            <span className="font-semibold">
              {loginRole === "admin"
                ? "Admin Responsibilities: "
                : "Employee Responsibilities: "}
            </span>
            {loginRole === "admin"
              ? "Manage employee directory, approve leave & expense claims, oversee payroll, and resolve service desk tickets."
              : "View profile, clock in/out attendance, apply for leave, submit expenses, and raise support tickets."}
          </div>
        </div>
      )}

      {status && (
        <div
          ref={statusRef}
          className={`mb-5 px-4 py-3 rounded-xl text-sm border ${
            status.type === "error"
              ? isDark
                ? "bg-rose-500/10 border-rose-500/30 text-rose-300"
                : "bg-rose-50 border-rose-200 text-rose-700"
              : isDark
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
              : "bg-emerald-50 border-emerald-200 text-emerald-700"
          }`}
        >
          {status.message}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "signup" && otpStep ? (
          <>
            <div>
              <label htmlFor="otp" className={labelClass}>
                Enter 4-Digit OTP sent to {form.email}
              </label>
              <input
                id="otp"
                name="otp"
                type="text"
                inputMode="numeric"
                maxLength={4}
                required
                value={otp}
                onChange={(e) => {
                  setOtp(e.target.value);
                  if (status) setStatus(null);
                }}
                placeholder="0123"
                className={`${inputClass} text-center tracking-[0.4em] font-mono text-base`}
              />
            </div>

            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => {
                  setOtpStep(false);
                  setOtp("");
                  setStatus(null);
                }}
                className={`cursor-pointer ${
                  isDark
                    ? "text-slate-400 hover:text-white"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                ← Edit details
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={handleSendOtp}
                className={`cursor-pointer disabled:opacity-50 ${
                  isDark
                    ? "text-indigo-400 hover:text-indigo-300"
                    : "text-indigo-600 hover:text-indigo-500"
                }`}
              >
                Resend OTP
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{ backgroundColor: "#178c92" }}
              className="w-full mt-2 py-2.5 px-4 rounded-xl hover:opacity-90 disabled:opacity-60 text-white font-medium text-sm transition-colors shadow-lg cursor-pointer"
            >
              {loading ? "Verifying..." : "Verify & Create Account"}
            </button>
          </>
        ) : (
          <>
            {mode === "signup" && (
              <>
                <div>
                  <label htmlFor="name" className={labelClass}>
                    Full Name
                  </label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    required
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Alex Johnson"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="department" className={labelClass}>
                    Department
                  </label>
                  <input
                    id="department"
                    name="department"
                    type="text"
                    value={form.department}
                    onChange={handleChange}
                    placeholder="Engineering"
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="gender" className={labelClass}>
                      Gender
                    </label>
                    <select
                      id="gender"
                      name="gender"
                      value={form.gender}
                      onChange={handleChange}
                      className={inputClass}
                    >
                      <option value="">Select gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                      <option value="Prefer not to say">
                        Prefer not to say
                      </option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="phone" className={labelClass}>
                      Phone
                    </label>
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      value={form.phone}
                      onChange={handleChange}
                      placeholder="+91 9876543210"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="location" className={labelClass}>
                    Location
                  </label>
                  <input
                    id="location"
                    name="location"
                    type="text"
                    value={form.location}
                    onChange={handleChange}
                    placeholder="New York, USA"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="bio" className={labelClass}>
                    Bio
                  </label>
                  <textarea
                    id="bio"
                    name="bio"
                    rows={2}
                    value={form.bio}
                    onChange={handleChange}
                    placeholder="Tell us a bit about yourself..."
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="avatar" className={labelClass}>
                    Profile Picture <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex items-center gap-3">
                    {form.avatar && (
                      <img
                        src={form.avatar}
                        alt="Profile preview"
                        className="h-10 w-10 rounded-full object-cover border border-indigo-400"
                      />
                    )}
                    <input
                      id="avatar"
                      name="avatar"
                      type="file"
                      accept="image/*"
                      disabled={form.uploadPhotoLater}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          setForm((prev) => ({
                            ...prev,
                            avatar: reader.result,
                          }));
                          if (status) setStatus(null);
                        };
                        reader.readAsDataURL(file);
                      }}
                      className={`w-full text-xs file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-[#178c92] file:text-white hover:file:bg-[#197277] disabled:opacity-50 ${
                        isDark ? "text-slate-300" : "text-slate-700"
                      }`}
                    />
                  </div>
                  <label
                    className={`mt-2 inline-flex items-center gap-2 text-xs cursor-pointer ${
                      isDark ? "text-slate-400" : "text-slate-600"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={form.uploadPhotoLater}
                      onChange={(e) => {
                        setForm((prev) => ({
                          ...prev,
                          uploadPhotoLater: e.target.checked,
                        }));
                        if (status) setStatus(null);
                      }}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>Upload later</span>
                  </label>
                </div>
              </>
            )}

            <div>
              <label htmlFor="email" className={labelClass}>
                Work Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                value={form.email}
                onChange={handleChange}
                placeholder="alex@company.com"
                className={inputClass}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="password"
                  className={`block text-xs font-medium ${
                    isDark ? "text-slate-300" : "text-slate-700"
                  }`}
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className={`text-xs cursor-pointer ${
                    isDark
                      ? "text-indigo-400 hover:text-indigo-300"
                      : "text-indigo-600 hover:text-indigo-500"
                  }`}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                required={!resetOtpStep}
                value={form.password}
                onChange={handleChange}
                placeholder="••••••••"
                className={inputClass}
              />
            </div>

            {mode === "signin" && resetOtpStep && (
              <div className="space-y-3 pt-2">
                <div>
                  <label htmlFor="reset-otp" className={labelClass}>
                    Enter 4-Digit OTP sent to {form.email}
                  </label>
                  <input
                    id="reset-otp"
                    name="otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    required
                    value={otp}
                    onChange={(e) => {
                      setOtp(e.target.value);
                      if (status) setStatus(null);
                    }}
                    placeholder="0123"
                    className={`${inputClass} text-center tracking-[0.4em] font-mono text-base`}
                  />
                </div>

                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setResetOtpStep(false);
                      setOtp("");
                      setStatus(null);
                    }}
                    className={`cursor-pointer ${
                      isDark
                        ? "text-slate-400 hover:text-white"
                        : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    ← Back to Login
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleSendOtp}
                    className={`cursor-pointer disabled:opacity-50 ${
                      isDark
                        ? "text-indigo-400 hover:text-indigo-300"
                        : "text-indigo-600 hover:text-indigo-500"
                    }`}
                  >
                    Resend OTP
                  </button>
                </div>
              </div>
            )}

            {mode === "signin" && resetPasswordStep && (
              <div className="space-y-3 pt-2">
                <div>
                  <label className={labelClass}>New Password</label>
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (status) setStatus(null);
                    }}
                    placeholder="Enter new password"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Confirm New Password</label>
                  <input
                    type="password"
                    required
                    value={confirmNewPassword}
                    onChange={(e) => {
                      setConfirmNewPassword(e.target.value);
                      if (status) setStatus(null);
                    }}
                    placeholder="Confirm new password"
                    className={inputClass}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setResetPasswordStep(false);
                    setResetToken("");
                    setNewPassword("");
                    setConfirmNewPassword("");
                    setStatus(null);
                  }}
                  className={`text-xs cursor-pointer ${
                    isDark
                      ? "text-slate-400 hover:text-white"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  ← Back to Login
                </button>
              </div>
            )}

            {mode === "signin" && !resetOtpStep && !resetPasswordStep && (
              <div className="space-y-2">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setForgotOptions((prev) => !prev)}
                    className={`text-xs font-medium cursor-pointer ${
                      isDark
                        ? "text-indigo-400 hover:text-indigo-300"
                        : "text-indigo-600 hover:text-indigo-500"
                    }`}
                  >
                    Forgot password?
                  </button>
                </div>

                {forgotOptions && (
                  <div
                    className={`p-3 rounded-xl border grid grid-cols-2 gap-2 ${
                      isDark
                        ? "bg-slate-800/60 border-white/10"
                        : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (!form.email) {
                          setStatus({
                            type: "error",
                            message: "Please enter your email first.",
                          });
                          return;
                        }
                        setStatus({
                          type: "success",
                          message: `Password reset link sent to ${form.email}.`,
                        });
                        setForgotOptions(false);
                      }}
                      className={`py-2 px-2.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                        isDark
                          ? "bg-slate-900 border-white/10 text-slate-200 hover:bg-slate-700"
                          : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      Password Reset Link
                    </button>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={async () => {
                        if (!form.email) {
                          setStatus({
                            type: "error",
                            message: "Please enter your email first.",
                          });
                          return;
                        }
                        const sent = await handleSendOtp();
                        if (sent) {
                          setResetOtpStep(true);
                          setForgotOptions(false);
                        }
                      }}
                      className="py-2 px-2.5 rounded-lg text-xs font-medium bg-[#178c92] hover:bg-[#197277] text-white cursor-pointer transition-colors disabled:opacity-60"
                    >
                      Reset via OTP
                    </button>
                  </div>
                )}
              </div>
            )}

            {mode === "signup" && (
              <div>
                <label htmlFor="confirmPassword" className={labelClass}>
                  Confirm Password
                </label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  required
                  value={form.confirmPassword}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className={inputClass}
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{
                backgroundColor:
                  mode === "signin" && !resetOtpStep
                    ? "rgb(16, 168, 16)"
                    : "#178c92",
              }}
              className="w-full mt-2 py-2.5 px-4 rounded-xl hover:opacity-90 disabled:opacity-60 text-white font-medium text-sm transition-colors shadow-lg cursor-pointer"
            >
              {loading
                ? resetOtpStep
                  ? "Verifying..."
                  : "Sending OTP..."
                : mode === "signin"
                ? resetOtpStep
                  ? "Verify OTP & Login"
                  : "Login"
                : "Send Verification OTP"}
            </button>
          </>
        )}
      </form>

      <p
        className={`mt-6 text-center text-xs ${
          isDark ? "text-slate-400" : "text-slate-500"
        }`}
      >
        {mode === "signin" ? (
          <>
            Don&apos;t have an account?{" "}
            <button
              type="button"
              onClick={() => switchMode("signup")}
              className={`text-base font-semibold cursor-pointer ${
                isDark
                  ? "text-indigo-400 hover:text-indigo-300"
                  : "text-indigo-600 hover:text-indigo-500"
              }`}
            >
              Sign Up
            </button>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => switchMode("signin")}
              className={`text-base font-semibold cursor-pointer ${
                isDark
                  ? "text-indigo-400 hover:text-indigo-300"
                  : "text-indigo-600 hover:text-indigo-500"
              }`}
            >
              Sign in
            </button>
          </>
        )}
      </p>
    </div>
  );
}
