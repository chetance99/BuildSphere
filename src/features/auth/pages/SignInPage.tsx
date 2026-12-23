import { useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Box,
  Button,
  Flex,
  Heading,
  IconButton,
  Input,
  Text,
} from "@chakra-ui/react";
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";
import backgroundImage from "../../../images/background-bg.jpg";
import { getErrorMessage } from "../../../core/errors/toAppError";
import { useAuth } from "../../../core/auth/useAuth";
import { FormField } from "../../../core/ui/FormField";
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
    <Flex
      minH="100vh"
      w="100%"
      position="relative"
      align="center"
      justify="center"
      px={4}
      py={8}
      backgroundImage={`url(${backgroundImage})`}
      backgroundSize="cover"
      backgroundPosition="center"
    >
      <Box
        position="absolute"
        inset={0}
        background="linear-gradient(135deg, rgba(15,72,102,0.90) 0%, rgba(109,58,167,0.86) 100%)"
      />

      <Box
        position="relative"
        zIndex={1}
        w="100%"
        maxW="430px"
        bg="white"
        rounded="xl"
        shadow="2xl"
        overflow="hidden"
      >
        <Box
          px={{ base: 5, sm: 7 }}
          py={6}
          background="linear-gradient(90deg, #0f4866 0%, #6d3aa7 100%)"
          color="white"
        >
          <Flex align="center" gap={3}>
            <Flex
              w="44px"
              h="44px"
              rounded="lg"
              bg="rgba(255,255,255,0.16)"
              align="center"
              justify="center"
              flexShrink={0}
            >
              <ShieldCheck size={24} />
            </Flex>
            <Box>
              <Heading size="lg" color="white" lineHeight="1.1">
                BuildSphere
              </Heading>
              <Text fontSize="sm" color="rgba(255,255,255,0.82)" mt={1}>
                Sai Surya Construction
              </Text>
            </Box>
          </Flex>
        </Box>

        <Box px={{ base: 5, sm: 7 }} py={6}>
          <Heading size="md" color="gray.800" mb={1}>
            Sign in
          </Heading>
          <Text fontSize="sm" color="gray.600" mb={5}>
            Sign in with your BuildSphere account to continue.
          </Text>

          {notice ? (
            <Box
              role="status"
              mb={4}
              bg="#fffbeb"
              border="1px solid"
              borderColor="#fcd34d"
              rounded="md"
              px={3}
              py={2.5}
            >
              <Text fontSize="sm" color="#92400e">
                {notice}
              </Text>
            </Box>
          ) : null}

          {formError ? (
            <Box
              role="alert"
              mb={4}
              bg="#fff5f5"
              border="1px solid"
              borderColor="#fecaca"
              rounded="md"
              px={3}
              py={2.5}
            >
              <Text fontSize="sm" color="red.700">
                {formError}
              </Text>
            </Box>
          ) : null}

          <form onSubmit={(event) => void handleSubmit(event)} noValidate>
            <Flex direction="column" gap={4}>
              <FormField label="Email" required error={errors.email}>
                <Flex
                  align="center"
                  gap={2}
                  border="1px solid"
                  borderColor={errors.email ? "red.400" : "gray.300"}
                  rounded="md"
                  px={3}
                  h="40px"
                  bg="white"
                  _focusWithin={{ borderColor: "blue.500", boxShadow: "0 0 0 1px #3182ce" }}
                >
                  <Mail size={16} color="#718096" />
                  <Input
                    type="email"
                    value={email}
                    autoComplete="email"
                    placeholder="you@example.com"
                    border="none"
                    outline="none"
                    p={0}
                    h="auto"
                    bg="transparent"
                    _focus={{ boxShadow: "none" }}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                      if (formError) setFormError(null);
                    }}
                  />
                </Flex>
              </FormField>

              <FormField label="Password" required error={errors.password}>
                <Flex
                  align="center"
                  gap={2}
                  border="1px solid"
                  borderColor={errors.password ? "red.400" : "gray.300"}
                  rounded="md"
                  px={3}
                  h="40px"
                  bg="white"
                  _focusWithin={{ borderColor: "blue.500", boxShadow: "0 0 0 1px #3182ce" }}
                >
                  <Lock size={16} color="#718096" />
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    border="none"
                    outline="none"
                    p={0}
                    h="auto"
                    bg="transparent"
                    _focus={{ boxShadow: "none" }}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      if (errors.password) {
                        setErrors((prev) => ({ ...prev, password: undefined }));
                      }
                      if (formError) setFormError(null);
                    }}
                  />
                  <IconButton
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    size="xs"
                    variant="ghost"
                    colorPalette="gray"
                    onClick={() => setShowPassword((current) => !current)}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </IconButton>
                </Flex>
              </FormField>

              <Button
                type="submit"
                colorPalette="blue"
                w="100%"
                mt={1}
                loading={submitting}
                loadingText="Signing in..."
                style={{
                  background: "linear-gradient(90deg, #0f4866 0%, #6d3aa7 100%)",
                  color: "white",
                }}
              >
                Sign In
              </Button>
            </Flex>
          </form>

          <Text fontSize="xs" color="gray.500" textAlign="center" mt={5}>
            Account access is managed by your BuildSphere administrator.
          </Text>
        </Box>
      </Box>
    </Flex>
  );
}
