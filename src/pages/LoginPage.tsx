import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getRoleHomePath, useAuth } from "@/features/auth";

const loginSchema = z.object({
  email: z.string().email("Informe um e-mail valido."),
  password: z.string().min(1, "Informe a senha."),
});

const signupSchema = z
  .object({
    fullName: z.string().min(3, "Informe seu nome completo."),
    email: z.string().email("Informe um e-mail valido."),
    password: z.string().min(6, "A senha deve ter pelo menos 6 caracteres."),
    confirmPassword: z.string().min(6, "Confirme sua senha."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas precisam ser iguais.",
    path: ["confirmPassword"],
  });

type LoginFormData = z.infer<typeof loginSchema>;
type SignupFormData = z.infer<typeof signupSchema>;
type AuthMode = "login" | "signup";

export function LoginPage() {
  const { login, signup } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<AuthMode>("login");
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const loginForm = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });
  const signupForm = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setFormError(null);
    setSuccessMessage(null);
  }

  async function onLogin(data: LoginFormData) {
    setFormError(null);
    setSuccessMessage(null);

    try {
      const profile = await login(data);
      navigate(getRoleHomePath(profile.role), { replace: true });
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Nao foi possivel entrar.");
    }
  }

  async function onSignup(data: SignupFormData) {
    setFormError(null);
    setSuccessMessage(null);

    try {
      const profile = await signup({
        fullName: data.fullName,
        email: data.email,
        password: data.password,
      });

      if (profile) {
        navigate(getRoleHomePath(profile.role), { replace: true });
        return;
      }

      signupForm.reset();
      setSuccessMessage(
        "Conta criada. Verifique seu e-mail para confirmar o cadastro antes de entrar."
      );
      setMode("login");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Nao foi possivel criar a conta.");
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted px-4 py-10">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{mode === "login" ? "Entrar no ScaleXClean" : "Criar conta"}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-5 grid grid-cols-2 rounded-md border bg-background p-1">
            <Button
              onClick={() => switchMode("login")}
              type="button"
              variant={mode === "login" ? "default" : "ghost"}
            >
              Entrar
            </Button>
            <Button
              onClick={() => switchMode("signup")}
              type="button"
              variant={mode === "signup" ? "default" : "ghost"}
            >
              Criar conta
            </Button>
          </div>

          {mode === "login" ? (
            <form className="space-y-4" onSubmit={loginForm.handleSubmit(onLogin)}>
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="login-email">
                  E-mail
                </label>
                <Input
                  id="login-email"
                  placeholder="voce@email.com"
                  type="email"
                  {...loginForm.register("email")}
                />
                {loginForm.formState.errors.email ? (
                  <p className="text-sm text-destructive">
                    {loginForm.formState.errors.email.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="login-password">
                  Senha
                </label>
                <Input
                  id="login-password"
                  type="password"
                  {...loginForm.register("password")}
                />
                {loginForm.formState.errors.password ? (
                  <p className="text-sm text-destructive">
                    {loginForm.formState.errors.password.message}
                  </p>
                ) : null}
              </div>

              {formError ? <p className="text-sm text-destructive">{formError}</p> : null}
              {successMessage ? (
                <p className="text-sm text-emerald-700">{successMessage}</p>
              ) : null}

              <Button
                className="w-full"
                disabled={loginForm.formState.isSubmitting}
                type="submit"
              >
                {loginForm.formState.isSubmitting ? "Entrando..." : "Entrar"}
              </Button>
            </form>
          ) : (
            <form className="space-y-4" onSubmit={signupForm.handleSubmit(onSignup)}>
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="signup-name">
                  Nome completo
                </label>
                <Input id="signup-name" {...signupForm.register("fullName")} />
                {signupForm.formState.errors.fullName ? (
                  <p className="text-sm text-destructive">
                    {signupForm.formState.errors.fullName.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="signup-email">
                  E-mail
                </label>
                <Input
                  id="signup-email"
                  placeholder="voce@email.com"
                  type="email"
                  {...signupForm.register("email")}
                />
                {signupForm.formState.errors.email ? (
                  <p className="text-sm text-destructive">
                    {signupForm.formState.errors.email.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="signup-password">
                  Senha
                </label>
                <Input
                  id="signup-password"
                  type="password"
                  {...signupForm.register("password")}
                />
                {signupForm.formState.errors.password ? (
                  <p className="text-sm text-destructive">
                    {signupForm.formState.errors.password.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="signup-confirm-password">
                  Confirmar senha
                </label>
                <Input
                  id="signup-confirm-password"
                  type="password"
                  {...signupForm.register("confirmPassword")}
                />
                {signupForm.formState.errors.confirmPassword ? (
                  <p className="text-sm text-destructive">
                    {signupForm.formState.errors.confirmPassword.message}
                  </p>
                ) : null}
              </div>

              {formError ? <p className="text-sm text-destructive">{formError}</p> : null}

              <Button
                className="w-full"
                disabled={signupForm.formState.isSubmitting}
                type="submit"
              >
                {signupForm.formState.isSubmitting ? "Criando..." : "Criar conta"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
