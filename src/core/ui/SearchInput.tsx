import { Search } from "lucide-react";
import { InputGroup, InputGroupAddon, InputGroupInput } from "./primitives/input-group";

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  "aria-label": string;
}

export function SearchInput({ value, onChange, ...rest }: SearchInputProps) {
  return (
    <InputGroup className="sm:max-w-xs">
      <InputGroupAddon>
        <Search aria-hidden="true" />
      </InputGroupAddon>
      <InputGroupInput value={value} onChange={(event) => onChange(event.target.value)} {...rest} />
    </InputGroup>
  );
}
