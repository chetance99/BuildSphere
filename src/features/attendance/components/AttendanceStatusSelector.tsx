import { Box, Button, Flex, Input, Text } from "@chakra-ui/react";
import {
  ATTENDANCE_STATUS_OPTIONS,
  type AttendanceStatus,
} from "../types";

interface AttendanceStatusSelectorProps {
  status: AttendanceStatus | "";
  overtimeHours: string;
  error?: string;
  onStatusChange: (status: AttendanceStatus | "") => void;
  onOvertimeHoursChange: (value: string) => void;
}

export function AttendanceStatusSelector({
  status,
  overtimeHours,
  error,
  onStatusChange,
  onOvertimeHoursChange,
}: AttendanceStatusSelectorProps) {
  return (
    <Box>
      <Flex gap={1.5} wrap="wrap">
        {ATTENDANCE_STATUS_OPTIONS.map((option) => {
          const selected = status === option.value;
          return (
            <Button
              key={option.value}
              size="xs"
              variant={selected ? "solid" : "outline"}
              borderColor={selected ? option.color : "gray.300"}
              color={selected ? option.color : "gray.600"}
              bg={selected ? option.bg : "white"}
              _hover={{ bg: selected ? option.bg : "gray.50" }}
              onClick={() => onStatusChange(option.value)}
              aria-pressed={selected}
            >
              {option.label}
            </Button>
          );
        })}
        {status !== "" ? (
          <Button
            size="xs"
            variant="ghost"
            color="gray.500"
            aria-label="Clear status for this labourer"
            onClick={() => onStatusChange("")}
          >
            Clear
          </Button>
        ) : null}
      </Flex>

      {status === "overtime" ? (
        <Box mt={2} maxW="170px">
          <Flex align="center" gap={2}>
            <Text fontSize="xs" color="gray.600" whiteSpace="nowrap">
              OT hours
            </Text>
            <Input
              size="xs"
              type="number"
              min={0}
              max={16}
              step={0.5}
              value={overtimeHours}
              onChange={(event) => onOvertimeHoursChange(event.target.value)}
              placeholder="e.g. 2"
              aria-label="Overtime hours"
            />
          </Flex>
          {error ? (
            <Text fontSize="xs" color="red.600" mt={1}>
              {error}
            </Text>
          ) : null}
        </Box>
      ) : null}
    </Box>
  );
}
