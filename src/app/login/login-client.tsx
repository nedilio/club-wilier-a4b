"use client";

import { LoginForm } from "@/components/login-form";
import { LoginContainer } from "@/components/login/login-container";

export function LoginClient() {
  return (
    <LoginContainer>
      <LoginForm />
    </LoginContainer>
  );
}
