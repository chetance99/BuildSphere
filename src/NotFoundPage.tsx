import { useNavigate } from "react-router-dom";
import { Box, Button, Flex, Heading, Text } from "@chakra-ui/react";
import { Compass, Home } from "lucide-react";
import { useAuth } from "./core/auth/useAuth";

export default function NotFoundPage() {
  const navigate = useNavigate();
  const { session } = useAuth();

  return (
    <Flex
      minH="100vh"
      w="100%"
      direction="column"
      align="center"
      justify="center"
      textAlign="center"
      px={4}
      py={10}
      bg="#f5f7fa"
    >
      <Box
        w="72px"
        h="72px"
        rounded="full"
        bg="#e8f1f7"
        display="flex"
        alignItems="center"
        justifyContent="center"
        mb={4}
        color="#0f4866"
      >
        <Compass size={34} />
      </Box>
      <Text fontSize="sm" fontWeight="700" color="#6d3aa7" letterSpacing="0.12em">
        404
      </Text>
      <Heading size="lg" color="gray.800" mt={1}>
        Page not found
      </Heading>
      <Text fontSize="sm" color="gray.600" mt={2} maxW="420px">
        The page you are looking for does not exist or may have been moved.
      </Text>
      <Button
        mt={5}
        colorPalette="blue"
        onClick={() => navigate(session ? "/dashboard" : "/signin")}
        style={{
          background: "linear-gradient(90deg, #0f4866 0%, #6d3aa7 100%)",
          color: "white",
        }}
      >
        <Home size={16} />
        {session ? "Back to Dashboard" : "Go to Sign In"}
      </Button>
    </Flex>
  );
}
