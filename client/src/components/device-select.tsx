import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

interface DeviceSelectProps {
  label: string;
  icon: React.ReactNode;
  devices: MediaDeviceInfo[];
  value: string;
  disabled?: boolean;
  emptyLabel?: string;
  onChange: (deviceId: string) => void;
}

/**
 * The shared native-device picker. Native selects are intentional: they open
 * the platform's own list, work with screen readers and never trap focus.
 */
export const DeviceSelect = ({
  label,
  icon,
  devices,
  value,
  disabled,
  emptyLabel = "No device found",
  onChange,
}: DeviceSelectProps) => (
  <label className="block">
    <span className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
      {icon}
      {label}
    </span>
    <span className="relative block">
      <select
        value={value}
        disabled={disabled || devices.length === 0}
        onChange={(event) => onChange(event.target.value)}
        className={cn(
          "h-10 w-full appearance-none truncate rounded-lg border border-white/10 bg-black/40 px-2.5 pr-8 text-[13px] text-foreground shadow-recessed",
          "transition-colors focus-visible:border-signal/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/15",
          "disabled:cursor-not-allowed disabled:opacity-50"
        )}
      >
        {devices.length === 0 ? (
          <option value="">{emptyLabel}</option>
        ) : (
          devices.map((device, index) => (
            <option key={device.deviceId || index} value={device.deviceId}>
              {device.label || `${label} ${index + 1}`}
            </option>
          ))
        )}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
    </span>
  </label>
);

export default DeviceSelect;
