import { Suspense } from "react";
import SigninForm from "./signin-form";

export default function SigninPage() {
  return (
    <Suspense fallback={<main className="auth-page">Loading...</main>}>
      <SigninForm />
    </Suspense>
  );
}
