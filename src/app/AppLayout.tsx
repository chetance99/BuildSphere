import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Box, Button, Flex, IconButton, Text } from "@chakra-ui/react";
import { HardHat, LogOut } from "lucide-react";
import { useAuth } from "../core/auth/useAuth";
import { ConfirmDialog } from "../core/ui/ConfirmDialog";
import { modules } from "./modules";

const navItems = modules
  .flatMap((module) =>
    module.nav
      ? [
          {
            id: module.id,
            label: module.nav.label,
            path: module.nav.path,
            icon: module.nav.icon,
            order: module.nav.order,
          },
        ]
      : []
  )
  .sort((a, b) => a.order - b.order);

function Brand() {
  return (
    <Flex align="center" gap={3}>
      <Flex
        w="36px"
        h="36px"
        rounded="lg"
        flexShrink={0}
        align="center"
        justify="center"
        background="linear-gradient(135deg, #0f4866 0%, #6d3aa7 100%)"
        color="white"
      >
        <HardHat size={19} />
      </Flex>
      <Box minW={0}>
        <Text fontWeight="800" fontSize="md" color="gray.800" lineHeight="1.1">
          BuildSphere
        </Text>
        <Text fontSize="xs" color="gray.500" lineHeight="1.2">
          Sai Surya Construction
        </Text>
      </Box>
    </Flex>
  );
}

export function AppLayout() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const email = user?.email ?? "Signed in";
  const initial = (user?.email ?? "U").charAt(0).toUpperCase();

  const handleSignOut = async () => {
    await signOut();
    setConfirmOpen(false);
    navigate("/signin", { replace: true });
  };

  return (
    <Flex minH="100vh" w="100%" bg="#f5f7fa">
      <Box
        as="aside"
        display={{ base: "none", md: "flex" }}
        flexDirection="column"
        w="248px"
        flexShrink={0}
        bg="white"
        borderRight="1px solid"
        borderColor="gray.200"
        position="sticky"
        top={0}
        h="100vh"
        overflowY="auto"
      >
        <Box px={4} py={4} borderBottom="1px solid" borderColor="gray.100">
          <Brand />
        </Box>

        <Box as="nav" aria-label="Primary" flex="1" px={3} py={4}>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.id}
                to={item.path}
                style={{ textDecoration: "none", display: "block" }}
              >
                {({ isActive }) => (
                  <Flex
                    align="center"
                    gap={3}
                    px={3}
                    py={2.5}
                    mb={1}
                    rounded="md"
                    fontSize="sm"
                    fontWeight={isActive ? "700" : "500"}
                    color={isActive ? "#5b21b6" : "gray.600"}
                    bg={isActive ? "rgba(109,58,167,0.10)" : "transparent"}
                    borderLeft="3px solid"
                    borderLeftColor={isActive ? "#6d3aa7" : "transparent"}
                    _hover={{ bg: isActive ? "rgba(109,58,167,0.12)" : "gray.100" }}
                    transition="background 0.15s ease"
                  >
                    <Icon size={18} />
                    {item.label}
                  </Flex>
                )}
              </NavLink>
            );
          })}
        </Box>

        <Box p={4} borderTop="1px solid" borderColor="gray.200">
          <Flex align="center" gap={3} mb={3} minW={0}>
            <Flex
              w="34px"
              h="34px"
              rounded="full"
              bg="#e8f1f7"
              color="#0f4866"
              align="center"
              justify="center"
              fontWeight="700"
              fontSize="sm"
              flexShrink={0}
            >
              {initial}
            </Flex>
            <Box minW={0}>
              <Text
                fontSize="sm"
                fontWeight="600"
                color="gray.800"
                overflow="hidden"
                textOverflow="ellipsis"
                whiteSpace="nowrap"
                title={email}
              >
                {email}
              </Text>
              <Text fontSize="xs" color="gray.500">
                Signed in
              </Text>
            </Box>
          </Flex>
          <Button size="sm" variant="outline" w="100%" onClick={() => setConfirmOpen(true)}>
            <LogOut size={15} />
            Sign Out
          </Button>
        </Box>
      </Box>

      <Box flex="1" minW={0} display="flex" flexDirection="column">
        <Flex
          display={{ base: "flex", md: "none" }}
          position="sticky"
          top={0}
          zIndex={20}
          bg="white"
          borderBottom="1px solid"
          borderColor="gray.200"
          px={4}
          py={3}
          align="center"
          justify="space-between"
          gap={3}
        >
          <Brand />
          <IconButton
            aria-label="Sign out"
            size="sm"
            variant="ghost"
            onClick={() => setConfirmOpen(true)}
          >
            <LogOut size={18} />
          </IconButton>
        </Flex>

        <Box
          as="main"
          flex="1"
          w="100%"
          maxW="1440px"
          mx="auto"
          p={{ base: 4, md: 6 }}
          pb={{ base: "88px", md: 6 }}
        >
          <Outlet />
        </Box>
      </Box>

      <Box
        as="nav"
        aria-label="Primary mobile navigation"
        className="bottom-nav"
        display={{ base: "block", md: "none" }}
        position="fixed"
        bottom={0}
        left={0}
        right={0}
        bg="white"
        borderTop="1px solid"
        borderColor="gray.200"
        zIndex={30}
        boxShadow="0 -2px 10px rgba(0,0,0,0.04)"
      >
        <Flex>
          {navItems.map((item) => {
            const Icon = item.icon;
            const shortLabel = item.id === "attendance" ? "Attendance" : item.label;
            return (
              <NavLink
                key={item.id}
                to={item.path}
                style={{ flex: 1, minWidth: 0, textDecoration: "none" }}
              >
                {({ isActive }) => (
                  <Flex
                    direction="column"
                    align="center"
                    justify="center"
                    gap={0.5}
                    py={2}
                    px={1}
                    color={isActive ? "#5b21b6" : "gray.500"}
                  >
                    <Icon size={18} />
                    <Text
                      fontSize="10px"
                      fontWeight={isActive ? "700" : "500"}
                      textAlign="center"
                      lineHeight="1.15"
                    >
                      {shortLabel}
                    </Text>
                  </Flex>
                )}
              </NavLink>
            );
          })}
        </Flex>
      </Box>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Sign out?"
        description="You will be signed out on this device and returned to the Sign In page."
        confirmLabel="Sign Out"
        cancelLabel="Cancel"
        tone="danger"
        onConfirm={handleSignOut}
      />
    </Flex>
  );
}
