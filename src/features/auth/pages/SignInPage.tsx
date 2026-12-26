import { useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import backgroundImage from "../../../images/background-bg.jpg";
import { getErrorMessage } from "../../../core/errors/toAppError";
import { useAuth } from "../../../core/auth/useAuth";
import { BrandMark } from "../../../core/ui/Brand";
import { FormField } from "../../../core/ui/FormField";
import { Alert, AlertDescription } from "../../../core/ui/primitives/alert";
import { Button } from "../../../core/ui/primitives/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "../../../core/ui/primitives/input-group";
import { validateSignIn } from "../../../core/utils/validation";
import { signInWithEmail } from "../api";

interface LocationState {
  from?: string;
}

function resolveReturnPath(state: unknown): string {
  if (typeof state !== "object" || state === null) return "/dashboard";
  const from = (state as LocationState).from;
  if (
    typeof from === "string" &&
    from.startsWith("/") &&
    !from.startsWith("//") &&
    !from.startsWith("/signin")
  ) {
    return from;
  }
  return "/dashboard";
}

export default function SignInPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { notice } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const nextErrors = validateSignIn(email, password);
    setErrors(nextErrors);
    setFormError(null);
    if (nextErrors.email || nextErrors.password) return;

    setSubmitting(true);
    try {
      await signInWithEmail(email, password);
      const target = resolveReturnPath(location.state);
      navigate(target, { replace: true });
    } catch (err) {
      setFormError(getErrorMessage(err, "Could not sign in. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <div
        className="relative hidden bg-cover bg-center lg:block"
        style={{ backgroundImage: `url(${backgroundImage})` }}
      >
        <div className="absolute inset-0 bg-linear-to-t from-primary via-primary/80 to-primary/50" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-primary-foreground">
          <p className="max-w-md text-3xl leading-tight font-semibold tracking-tight">
            Works, stock, labour and billing for every site.
          </p>
          <p className="mt-3 text-sm text-primary-foreground/75">Sai Surya Construction</p>
        </div>
      </div>

      <div className="flex items-center justify-center bg-card px-5 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3">
            <BrandMark className="size-11" />
            <div>
              <h1 className="text-xl leading-tight font-semibold tracking-tight">BuildSphere</h1>
              <p className="text-sm text-muted-foreground">Sai Surya Construction</p>
            </div>
          </div>

          <h2 className="text-lg font-semibold">Sign in</h2>
          <p className="mt-1 mb-5 text-sm text-muted-foreground">
            Sign in with your BuildSphere account to continue.
          </p>

          {notice ? (
            <Alert role="status" className="mb-4 border-amber-300 bg-amber-50">
              <AlertDescription className="text-amber-800">{notice}</AlertDescription>
            </Alert>
          ) : null}

          {formError ? (
            <Alert variant="destructive" className="mb-4 border-red-200 bg-red-50">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          ) : null}

          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => void handleSubmit(event)}
            noValidate
          >
            <FormField label="Email" required error={errors.email}>
              <InputGroup className="h-10">
                <InputGroupAddon>
                  <Mail aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  type="email"
                  value={email}
                  autoComplete="email"
                  placeholder="you@example.com"
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                    if (formError) setFormError(null);
                  }}
                />
              </InputGroup>
            </FormField>

            <FormField label="Password" required error={errors.password}>
              <InputGroup className="h-10">
                <InputGroupAddon>
                  <Lock aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  type={showPassword ? "text" : "password"}
                  value={password}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (errors.password) {
                      setErrors((prev) => ({ ...prev, password: undefined }));
                    }
                    if (formError) setFormError(null);
                  }}
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    size="icon-xs"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((current) => !current)}
                  >
                    {showPassword ? <EyeOff /> : <Eye />}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
            </FormField>

            <Button type="submit" size="lg" className="mt-1 w-full" loading={submitting}>
              {submitting ? "Signing in..." : "Sign In"}
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            Account access is managed by your BuildSphere administrator.
          </p>
        </div>
      </div>
    </div>
  );
}
