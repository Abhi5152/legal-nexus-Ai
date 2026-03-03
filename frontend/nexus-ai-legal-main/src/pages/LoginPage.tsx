import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import SEO from "@/components/SEO";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Scale,
  Eye,
  EyeOff,
  Loader2,
  Shield,
  Lock,
} from "lucide-react";

export function LoginPage() {
  const { login, loginWithGoogle, isLoading, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isAuthenticated) navigate("/dashboard");
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Login form submitted', { email, password: '***', isLoading });
    setError("");
    try {
      console.log('Calling login function...');
      await login(email, password);
      console.log('Login successful, navigating to dashboard...');
      navigate("/dashboard");
    } catch (err: any) {
      console.error('Login error:', err);
      setError(err?.message || "Failed to sign in");
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      <SEO
        title="Login"
        description="Secure login for Legal Nexus AI. Access your case files and legal research tools."
      />
      {/* ================= LEFT BRAND PANEL ================= */}
      <div className="hidden lg:flex relative items-center justify-center bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-900 text-white overflow-hidden">
        {/* subtle pattern */}
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] bg-[length:24px_24px]" />

        <div className="relative z-10 max-w-xl px-12">
          <div className="flex items-center gap-4 mb-12">
            <div className="p-3 rounded-xl bg-white/10 backdrop-blur">
              <Scale className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="font-display text-3xl font-bold">
                Legal Nexus AI
              </h1>
              <p className="text-white/70">
                For Indian Legal Professionals
              </p>
            </div>
          </div>

          <h2 className="font-display text-4xl font-bold leading-tight mb-6">
            Streamline Your Legal Practice with AI-Powered Intelligence
          </h2>

          <p className="text-lg text-white/80 mb-10">
            Case management, document handling, and legal research — all in one
            secure platform built exclusively for Indian lawyers.
          </p>

          <div className="grid grid-cols-2 gap-4">
            <Feature icon={Shield} text="Legaly Verified" />
            <Feature icon={Lock} text="End-to-End Encrypted" />
          </div>

          <p className="mt-16 text-sm text-white/60">
            Trusted by 5,000+ advocates across India
          </p>
        </div>
      </div>

      {/* ================= RIGHT LOGIN PANEL ================= */}
      <div className="flex items-center justify-center px-6 py-12 bg-background">
        <div className="w-full max-w-md">
          {/* Mobile header */}
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <Scale className="w-6 h-6 text-primary" />
            <span className="font-display text-xl font-bold">
              Legal Nexus AI
            </span>
          </div>

          <Card className="shadow-xl border border-border">
            <CardHeader>
              <CardTitle className="font-display text-2xl">
                Welcome
              </CardTitle>
              <CardDescription>
                Sign in to your Legal Nexus account
              </CardDescription>
            </CardHeader>

            <CardContent>
              <Button
                variant="outline"
                className="w-full mb-4"
                onClick={() => loginWithGoogle()}
                disabled={isLoading}
              >
                <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.24-.19-.6z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    fill="#EA4335"
                  />
                </svg>
                Sign in with Google
              </Button>
              <div className="relative mb-4">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">
                    Or continue with
                  </span>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="text-sm p-3 rounded-lg bg-destructive/10 text-destructive border border-destructive/20">
                    {error}
                  </div>
                )}

                <div className="space-y-2">
                  <Label>Email Address</Label>
                  <Input
                    type="email"
                    placeholder="advocate@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <Label>Password</Label>
                    <Link
                      to="/forgot-password"
                      className="text-sm text-primary hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>

                  <div className="relative">
                    <Input
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  size="lg"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Signing in…
                    </>
                  ) : (
                    "Sign In"
                  )}
                </Button>
              </form>

              <p className="mt-6 text-sm text-center text-muted-foreground">
                Don’t have an account?{" "}
                <Link
                  to="/register"
                  className="text-primary font-medium hover:underline"
                >
                  Register here
                </Link>
              </p>

              <div className="mt-6 text-xs text-muted-foreground flex items-center justify-center gap-2 border border-border rounded-lg p-3">
                <Shield className="w-4 h-4" />
                Secure authentication verified by Bar Council credentials
              </div>

            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

// Add global log capture
if (typeof window !== 'undefined' && !(window as any).__logHookInstalled) {
  (window as any).__logHookInstalled = true;
  const originalLog = console.log;
  const originalError = console.error;
  (window as any).__logs = [];

  const updateLogUI = () => {
    const el = document.getElementById('debug-logs');
    if (el) {
      el.innerText = (window as any).__logs.slice(-10).join('\n');
    }
  };

  console.log = (...args) => {
    const msg = args.map(a => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' ');
    (window as any).__logs.push(`[LOG] ${msg}`);
    originalLog(...args);
    updateLogUI();
  };

  console.error = (...args) => {
    const msg = args.map(a => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' ');
    (window as any).__logs.push(`[ERR] ${msg}`);
    originalError(...args);
    updateLogUI();
  };
}

/* ---------- Feature Pill ---------- */
function Feature({
  icon: Icon,
  text,
}: {
  icon: React.ElementType;
  text: string;
}) {
  return (
    <div className="flex items-center gap-3 text-white/80">
      <div className="p-2 rounded-md bg-white/15">
        <Icon className="w-4 h-4 text-white" />
      </div>
      <span className="text-sm">{text}</span>
    </div>
  );
}
