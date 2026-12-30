import { useState } from "react";
import { CircularProgress } from "@mui/material";
import { toast } from "react-toastify";
import CustomButton from "../../../components/CustomButton/CustomButton";
import { useGetPayrollSettingsQuery, useUpdatePayrollSettingsMutation } from "../payrollApi";
import type { IPayrollSettings } from "../payroll.types";
import { errorText, toAmount, inputClass } from "../payrollUtils";
import { Field, LoadError } from "./PayrollFields";

const SettingsForm = ({ settings }: { settings: IPayrollSettings }) => {
  const [hours, setHours] = useState(String(settings.half_day_min_hours));
  const [lateOn, setLateOn] = useState(settings.lates_per_cut > 0);
  const [lateAfter, setLateAfter] = useState(settings.late_after ?? "");
  const [perCut, setPerCut] = useState(String(settings.lates_per_cut || 3));
  const [cutDays, setCutDays] = useState(String(settings.late_cut_days));
  const [name, setName] = useState(settings.company_name);
  const [subtitle, setSubtitle] = useState(settings.company_subtitle);
  const [address, setAddress] = useState(settings.company_address);
  const [save, { isLoading }] = useUpdatePayrollSettingsMutation();

  const problem = (() => {
    if (!(toAmount(hours) <= 24)) return "Half-day hours must be between 0 and 24.";
    if (lateOn && !lateAfter) return "Set the time after which a check-in is late.";
    if (lateOn && !(Number.isInteger(toAmount(perCut)) && toAmount(perCut) >= 1 && toAmount(perCut) <= 31))
      return "Number of late arrivals must be between 1 and 31.";
    if (lateOn && !(toAmount(cutDays) > 0 && toAmount(cutDays) <= 5)) return "Days to cut must be between 0.5 and 5.";
    if (!name.trim()) return "Company name is required.";
    return "";
  })();

  const handleSave = async () => {
    try {
      await save({
        half_day_min_hours: toAmount(hours),
        late_after: lateAfter || null,
        lates_per_cut: lateOn ? toAmount(perCut) : 0,
        late_cut_days: lateOn ? toAmount(cutDays) : settings.late_cut_days,
        company_name: name.trim(),
        company_subtitle: subtitle.trim(),
        company_address: address.trim(),
      }).unwrap();
      toast.success("Settings saved. Recalculate a draft month to use them.");
    } catch (err) {
      toast.error(errorText(err));
    }
  };

  return (
    <div className="max-w-2xl flex flex-col gap-6">
      <section className="flex flex-col gap-4">
        <h3 className="text-base font-semibold text-black-80">Attendance rules</h3>
        <div className="w-64">
          <Field label="Half day if under (hours)" hint="Time between check-in and check-out. 0 turns it off.">
            <input inputMode="decimal" value={hours} onChange={(e) => setHours(e.target.value)} className={inputClass()} />
          </Field>
        </div>
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={lateOn}
            onChange={(e) => setLateOn(e.target.checked)}
            className="mt-0.5 w-4 h-4 accent-[var(--primary)] cursor-pointer"
          />
          <span>
            <span className="block text-sm font-medium text-black-80">Cut salary for late arrivals</span>
            <span className="block text-xs text-black-50 mt-0.5">
              Approved short leave or first-half leave doesn't count as late
            </span>
          </span>
        </label>
        {lateOn && (
          <div className="grid grid-cols-3 gap-4">
            <Field label="Late after">
              <input type="time" value={lateAfter} onChange={(e) => setLateAfter(e.target.value)} className={inputClass()} />
            </Field>
            <Field label="Every (late arrivals)">
              <input inputMode="numeric" value={perCut} onChange={(e) => setPerCut(e.target.value)} className={inputClass()} />
            </Field>
            <Field label="Cut (days)">
              <input inputMode="decimal" value={cutDays} onChange={(e) => setCutDays(e.target.value)} className={inputClass()} />
            </Field>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-4 pt-6 border-t border-gray-100">
        <h3 className="text-base font-semibold text-black-80">On the payslip</h3>
        <Field label="Company name">
          <input value={name} maxLength={200} onChange={(e) => setName(e.target.value)} className={inputClass()} />
        </Field>
        <Field label="Line under the name" hint="Leave empty to hide it">
          <input value={subtitle} maxLength={200} onChange={(e) => setSubtitle(e.target.value)} className={inputClass()} />
        </Field>
        <Field label="Company address" hint="Leave empty to hide it">
          <input value={address} maxLength={500} onChange={(e) => setAddress(e.target.value)} className={inputClass()} />
        </Field>
      </section>

      <div className="flex items-center gap-4">
        <CustomButton
          label={isLoading ? "Saving…" : "Save settings"}
          buttonStyle={isLoading || problem ? "disabled" : "primary"}
          disabled={isLoading || !!problem}
          onClick={handleSave}
        />
        {problem && <p className="text-sm text-red-600">{problem}</p>}
      </div>
    </div>
  );
};

const PayrollSettings = () => {
  const { data, isError, refetch } = useGetPayrollSettingsQuery();
  if (data) return <SettingsForm settings={data} />;
  if (isError) return <LoadError text="Settings didn't load" onRetry={refetch} />;
  return (
    <div className="flex justify-center py-24">
      <CircularProgress size={28} sx={{ color: "var(--primary)" }} />
    </div>
  );
};

export default PayrollSettings;
