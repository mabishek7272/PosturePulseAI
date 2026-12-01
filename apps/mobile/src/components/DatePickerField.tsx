import { useRef, useState, type ComponentRef } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { daysInMonth, isFutureDate, toIsoDate, todayYmd } from "../lib/calendar";
import { colors } from "../theme/colors";

type Props = {
  /** ISO "YYYY-MM-DD", or "" when nothing valid is entered. */
  value: string;
  onChange: (iso: string) => void;
  label?: string;
  disabled?: boolean;
};

const MIN_YEAR = 1900;

/** Why the three boxes do not make a date yet, or null when they do (or are still being typed). */
export function dateEntryProblem(day: string, month: string, year: string): string | null {
  if (day === "" || month === "" || year.length < 4) return null;
  const d = Number(day);
  const m = Number(month);
  const y = Number(year);
  if (m < 1 || m > 12) return "Month must be 01 to 12.";
  if (y < MIN_YEAR) return `Year must be ${MIN_YEAR} or later.`;
  if (d < 1 || d > daysInMonth(y, m)) return "That day does not exist in this month.";
  if (isFutureDate({ year: y, month: m, day: d })) return "Date of birth cannot be in the future.";
  return null;
}

/**
 * Date of birth as three separate boxes - DD, MM, YYYY - that jump to the next box as
 * digits are typed. Faster than scrolling a calendar back through decades. The
 * parent only ever receives a real, non-future ISO date, or "" while it is incomplete.
 * Pure JS - no native module, so it ships over the air.
 */
export function DatePickerField({ value, onChange, label = "Date of birth", disabled }: Props) {
  const initial = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const [day, setDay] = useState(initial?.[3] ?? "");
  const [month, setMonth] = useState(initial?.[2] ?? "");
  const [year, setYear] = useState(initial?.[1] ?? "");
  const monthRef = useRef<ComponentRef<typeof TextInput>>(null);
  const yearRef = useRef<ComponentRef<typeof TextInput>>(null);

  function emit(d: string, m: string, y: string) {
    if (d !== "" && m !== "" && y.length === 4 && dateEntryProblem(d, m, y) === null) {
      onChange(toIsoDate({ year: Number(y), month: Number(m), day: Number(d) }));
    } else {
      onChange("");
    }
  }

  const digits = (text: string, max: number) => text.replace(/\D/g, "").slice(0, max);
  const problem = dateEntryProblem(day, month, year);
  const today = todayYmd();

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        <TextInput
          style={[styles.box, styles.small, problem && styles.boxBad]}
          accessibilityLabel={`${label}: day`}
          placeholder="DD"
          placeholderTextColor={colors.textFaint}
          keyboardType="number-pad"
          maxLength={2}
          editable={!disabled}
          value={day}
          onChangeText={(t) => {
            const next = digits(t, 2);
            setDay(next);
            emit(next, month, year);
            // A first digit of 4-9 cannot start a two-digit day, so move on straight away.
            if (next.length === 2 || (next.length === 1 && Number(next) > 3)) monthRef.current?.focus();
          }}
        />
        <Text style={styles.sep}>/</Text>
        <TextInput
          ref={monthRef}
          style={[styles.box, styles.small, problem && styles.boxBad]}
          accessibilityLabel={`${label}: month`}
          placeholder="MM"
          placeholderTextColor={colors.textFaint}
          keyboardType="number-pad"
          maxLength={2}
          editable={!disabled}
          value={month}
          onChangeText={(t) => {
            const next = digits(t, 2);
            setMonth(next);
            emit(day, next, year);
            if (next.length === 2 || (next.length === 1 && Number(next) > 1)) yearRef.current?.focus();
          }}
        />
        <Text style={styles.sep}>/</Text>
        <TextInput
          ref={yearRef}
          style={[styles.box, styles.wide, problem && styles.boxBad]}
          accessibilityLabel={`${label}: year`}
          placeholder="YYYY"
          placeholderTextColor={colors.textFaint}
          keyboardType="number-pad"
          maxLength={4}
          editable={!disabled}
          value={year}
          onChangeText={(t) => {
            const next = digits(t, 4);
            setYear(next);
            emit(day, month, next);
          }}
        />
      </View>
      {problem ? (
        <Text style={styles.problem}>{problem}</Text>
      ) : (
        <Text style={styles.hint}>Day / month / year, for example 07 / 03 / {today.year - 30}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 10 },
  label: { color: colors.textSecondary, fontSize: 12, fontWeight: "600", marginBottom: 6 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  box: {
    height: 46, borderRadius: 12, borderWidth: 1, borderColor: colors.hairline, backgroundColor: colors.white,
    textAlign: "center", color: colors.text, fontSize: 16, fontWeight: "600",
  },
  boxBad: { borderColor: "#c0392b" },
  small: { width: 62 },
  wide: { width: 92 },
  sep: { color: colors.textFaint, fontSize: 18 },
  hint: { color: colors.textFaint, fontSize: 11.5, marginTop: 5 },
  problem: { color: "#c0392b", fontSize: 12, marginTop: 5 },
});
