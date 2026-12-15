import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Open a Premium Crown Elite account to invest, deposit and withdraw.",
};

export default function RegisterPage() {
  return <RegisterForm />;
}
