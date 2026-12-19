import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  LockKeyhole,
  KeyRound,
  Mail,
  ShieldCheck,
} from "lucide-react";

import {
  loginAdmin,
  saveAdminSession,
} from "../services/adminAuthService";

function Login() {
  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [
    showPassword,
    setShowPassword,
  ] = useState(false);

  const [
    loading,
    setLoading,
  ] = useState(false);

  const [
    errorMessage,
    setErrorMessage,
  ] = useState("");

  const [challenge, setChallenge] = useState(null);
  const [otp, setOtp] = useState("");
  const inFlight = useRef(false);
  const navigate = useNavigate();

  /* =========================================================
     EMAIL VALIDATION
  ========================================================= */

  const isValidEmail = (
    value
  ) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      String(
        value || ""
      ).trim()
    );

  /* =========================================================
     LOGIN
  ========================================================= */

  const resetVerification = () => {
    if (inFlight.current) return;
    setChallenge(null);
    setOtp("");
    setPassword("");
    setShowPassword(false);
    setErrorMessage("");
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    if (inFlight.current) return;

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      setErrorMessage("Please enter your email and password.");
      return;
    }
    if (!isValidEmail(normalizedEmail)) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }
    if (challenge && !/^\d{6}$/.test(otp)) {
      setErrorMessage("Enter the six-digit code from your email.");
      return;
    }

    inFlight.current = true;
    setLoading(true);
    setErrorMessage("");
    try {
      const verification = challenge ? { challengeId: challenge.id, otp } : undefined;
      const response = await loginAdmin(normalizedEmail, password, verification);

      if (response?.success !== true) {
        throw new Error(response?.message || "Sign-in failed.");
      }
      if (response.mfaRequired === true) {
        const id = response.challengeId;
        if (verification || typeof id !== "string" || !id.trim() || id.length > 512) {
          throw new Error("Could not start email verification. Please start over.");
        }
        setChallenge({ id });
        setOtp("");
        setShowPassword(false);
        return;
      }
      const { token, data: admin } = response;
      if (typeof token !== "string" || !token.trim() || !admin || typeof admin !== "object" || Array.isArray(admin)) {
        throw new Error("The server did not return a sign-in session.");
      }

      saveAdminSession(token, admin);
      setPassword("");
      setOtp("");
      setChallenge(null);
      navigate("/dashboard", { replace: true });
    } catch (error) {
      // Do not log request errors: the request can contain the password and OTP.
      setErrorMessage(error?.response?.data?.message || error?.message || "Sign-in failed. Please try again.");
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF9EE] flex items-center justify-center px-4 py-8 relative overflow-hidden">

      {/* =====================================================
          BACKGROUND
      ===================================================== */}

      <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-[#FFEDB9] opacity-80" />

      <div className="absolute -bottom-32 -right-24 w-80 h-80 rounded-full bg-[#FFF0C7] opacity-90" />

      <div className="absolute top-20 right-[10%] w-20 h-20 rounded-full bg-[#FFE09A] opacity-40" />

      {/* =====================================================
          LOGIN WRAPPER
      ===================================================== */}

      <div className="relative w-full max-w-md">

        {/* ===================================================
            BRAND
        =================================================== */}

        <div className="text-center mb-7">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FFF3D1] border border-[#F0D48C] mb-4">

            <ShieldCheck
              size={17}
              className="text-[#B87700]"
            />

            <span className="text-xs font-bold tracking-[0.18em] text-[#B87700]">
              SECURE ADMIN ACCESS
            </span>

          </div>

          <h1 className="text-4xl font-black tracking-tight text-[#1C1917]">
            ASAN Admin
          </h1>

          <p className="mt-2 text-sm text-[#8C8276]">
            Manage drivers, operations and platform activity.
          </p>
        </div>

        {/* ===================================================
            CARD
        =================================================== */}

        <div className="bg-[#FFFDF8] border border-[#EED69B] rounded-[28px] shadow-xl shadow-orange-100/50 px-6 sm:px-8 py-8">

          {/* =================================================
              HEADER
          ================================================= */}

          <div className="mb-7">
            <h2 className="text-2xl font-extrabold text-[#1C1917]">
              {challenge ? "Verify your email" : "Welcome back"}
            </h2>

            <p className="text-sm text-[#8C8276] mt-1">
              {challenge
                ? "Enter the six-digit code sent to " + email.trim() + "."
                : "Sign in using your administrator credentials."}
            </p>
          </div>

          {/* =================================================
              ERROR
          ================================================= */}

          {errorMessage && (
            <div role="alert" className="mb-5 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm font-medium text-red-600">
              {errorMessage}
            </div>
          )}

          {/* =================================================
              FORM
          ================================================= */}

          <form className="space-y-5" onSubmit={handleLogin} aria-busy={loading} noValidate>
            {!challenge && <>

            {/* ===============================================
                EMAIL
            =============================================== */}

            <div>
              <label htmlFor="admin-email" className="block text-sm font-semibold text-[#4A433B] mb-2">
                Email address
              </label>

              <div className="relative">

                <Mail
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9C9184]"
                />

                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  disabled={
                    loading
                  }
                  onChange={(
                    event
                  ) => {
                    setEmail(
                      event.target
                        .value
                    );

                    if (
                      errorMessage
                    ) {
                      setErrorMessage(
                        ""
                      );
                    }
                  }}
                  placeholder="admin@example.com"
                  className="w-full h-14 pl-12 pr-4 rounded-xl border border-[#E4D8C8] bg-white text-[#1C1917] placeholder:text-[#AAA096] outline-none transition focus:border-[#FFB000] focus:ring-4 focus:ring-[#FFB000]/10 disabled:opacity-60"
                />

              </div>
            </div>

            {/* ===============================================
                PASSWORD
            =============================================== */}

            <div>
              <label htmlFor="admin-password" className="block text-sm font-semibold text-[#4A433B] mb-2">
                Password
              </label>

              <div className="relative">

                <LockKeyhole
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9C9184]"
                />

                <input
                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }
                  id="admin-password"
                  autoComplete="current-password"
                  value={
                    password
                  }
                  disabled={
                    loading
                  }
                  onChange={(
                    event
                  ) => {
                    setPassword(
                      event.target
                        .value
                    );

                    if (
                      errorMessage
                    ) {
                      setErrorMessage(
                        ""
                      );
                    }
                  }}
                  placeholder="Enter your password"
                  className="w-full h-14 pl-12 pr-12 rounded-xl border border-[#E4D8C8] bg-white text-[#1C1917] placeholder:text-[#AAA096] outline-none transition focus:border-[#FFB000] focus:ring-4 focus:ring-[#FFB000]/10 disabled:opacity-60"
                />

                <button
                  type="button"
                  disabled={
                    loading
                  }
                  onClick={() =>
                    setShowPassword(
                      (
                        current
                      ) =>
                        !current
                    )
                  }
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8C8276] hover:text-[#1C1917] transition disabled:opacity-50"
                  aria-label={
                    showPassword
                      ? "Hide password"
                      : "Show password"
                  }
                >
                  {showPassword ? (
                    <EyeOff
                      size={19}
                    />
                  ) : (
                    <Eye
                      size={19}
                    />
                  )}
                </button>

              </div>
            </div>

            </>}
            {challenge && (
              <div>
                <label htmlFor="admin-otp" className="block text-sm font-semibold text-[#4A433B] mb-2">
                  Email verification code
                </label>
                <div className="relative">
                  <KeyRound size={19} aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9C9184]" />
                  <input
                    id="admin-otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    autoFocus
                    value={otp}
                    disabled={loading}
                    onChange={(event) => {
                      setOtp(event.target.value.replace(/[^0-9]/g, "").slice(0, 6));
                      setErrorMessage("");
                    }}
                    placeholder="Six-digit code"
                    className="w-full h-14 pl-12 pr-4 rounded-xl border border-[#E4D8C8] bg-white text-[#1C1917] outline-none focus:border-[#FFB000] focus:ring-4 focus:ring-[#FFB000]/10 disabled:opacity-60"
                  />
                </div>
              </div>
            )}

            {/* ===============================================
                LOGIN BUTTON
            =============================================== */}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-14 rounded-xl bg-[#FFB000] hover:bg-[#EFA500] active:scale-[0.99] transition text-[#1C1917] font-extrabold shadow-lg shadow-yellow-200/60 disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100"
            >
              {loading
                ? challenge ? "Verifying..." : "Signing in..."
                : challenge ? "Verify code and sign in" : "Sign in to Admin"}
            </button>
            {challenge && (
              <button type="button" onClick={resetVerification} disabled={loading}
                className="w-full text-sm font-semibold text-[#875300] hover:underline disabled:opacity-50">
                Start over
              </button>
            )}
          </form>

          {/* =================================================
              SECURITY INFO
          ================================================= */}

          <div className="mt-7 pt-6 border-t border-[#EEE4D5]">

            <div className="flex items-start gap-3">

              <ShieldCheck
                size={18}
                className="text-[#B87700] mt-0.5 shrink-0"
              />

              <p className="text-xs leading-5 text-[#8C8276]">
                This portal is restricted to authorized ASAN administrators. Admin sessions are securely authenticated before protected operations are available.
              </p>

            </div>

          </div>
        </div>

        {/* ===================================================
            FOOTER
        =================================================== */}

        <div className="text-center mt-6 text-xs text-[#9A9187]">
          ©{" "}
          {new Date().getFullYear()}{" "}
          ASAN Transport System
        </div>

      </div>

    </div>
  );
}

export default Login;