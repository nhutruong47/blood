import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export function ForgotPasswordPage() {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Forgot your password?</h2>
        <p className="mt-1 text-sm text-slate-600" role="status">
          Password recovery is currently unavailable. No reset email has been sent. Please contact
          support for help accessing your account.
        </p>
      </div>
      <Link
        to="/login"
        className="flex items-center justify-center gap-1.5 text-sm text-slate-600 hover:text-slate-900 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Back to sign in
      </Link>
    </div>
  );
}
