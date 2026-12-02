import { useEffect, useRef, useState, type ComponentRef } from "react";
import { type NativeScrollEvent, type NativeSyntheticEvent, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { MONTH_NAMES, birthYears, clampBirthDate, daysInMonth, formatLongDate, parseIsoDate, toIsoDate, todayYmd, type YMD } from "../lib/calendar";
import { colors } from "../theme/colors";

type Props = {
  /** ISO "YYYY-MM-DD", or "" when nothing is chosen. */
  value: string;
  onChange: (iso: string) => void;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
};

const ITEM_H = 40;
const VISIBLE = 5; // rows shown; the middle one is the selection
const PAD = ITEM_H * Math.floor(VISIBLE / 2);

/** One scrolling wheel. Snaps to a row; the row in the centre band is the value. */
function Wheel({ items, index, onIndex, label, width }: {
  items: string[];
  index: number;
  onIndex: (i: number) => void;
  label: string;
  width: number;
}) {
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  // Keep the wheel on the selected row when the selection is changed from outside (e.g. day clamped to 30).
  useEffect(() => {
    ref.current?.scrollTo({ y: index * ITEM_H, animated: false });
  }, [index, items.length]);

  function settle(e: NativeSyntheticEvent<NativeScrollEvent>) {
    const i = Math.max(0, Math.min(items.length - 1, Math.round(e.nativeEvent.contentOffset.y / ITEM_H)));
    if (i !== index) onIndex(i);
  }

  return (
    <View style={{ width }} accessible accessibilityLabel={`${label}: ${items[index] ?? ""}`} accessibilityRole="adjustable"
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === "increment") onIndex(Math.min(items.length - 1, index + 1));
        if (e.nativeEvent.actionName === "decrement") onIndex(Math.max(0, index - 1));
      }}
    >
      <Text style={styles.wheelLabel}>{label}</Text>
      <View style={styles.wheelBox}>
        <View pointerEvents="none" style={styles.band} />
        <ScrollView
          ref={ref}
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
          snapToInterval={ITEM_H}
          decelerationRate="fast"
          contentOffset={{ x: 0, y: index * ITEM_H }}
          contentContainerStyle={{ paddingVertical: PAD }}
          onMomentumScrollEnd={settle}
          onScrollEndDrag={(e) => {
            // A slow drag with no fling never fires onMomentumScrollEnd.
            if (Math.abs(e.nativeEvent.velocity?.y ?? 0) < 0.05) settle(e);
          }}
        >
          {items.map((item, i) => (
            <Pressable key={item} onPress={() => onIndex(i)} style={styles.item}>
              <Text style={[styles.itemText, i === index && styles.itemTextOn]}>{item}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

/**
 * Date of birth as three roller wheels - day, month, year - in a panel under the field.
 * "Done" saves the date; nothing is saved until then. Future dates cannot be chosen
 * (the day/month roll back to today). Pure JS - no native module, so it ships over the air.
 */
export function DatePickerField({ value, onChange, label = "Date of birth", placeholder = "Select date", disabled }: Props) {
  const selected = parseIsoDate(value);
  const today = todayYmd();
  const years = birthYears();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<YMD>(selected ?? { year: today.year - 30, month: 1, day: 1 });

  const days = Array.from({ length: daysInMonth(draft.year, draft.month) }, (_, i) => String(i + 1).padStart(2, "0"));
  const update = (next: YMD) => setDraft(clampBirthDate(next));

  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={selected ? `${label}: ${formatLongDate(value)}. Change` : `${label}. Choose`}
        disabled={disabled}
        onPress={() => {
          if (!open) setDraft(selected ?? { year: today.year - 30, month: 1, day: 1 });
          setOpen((o) => !o);
        }}
        style={[styles.field, open && styles.fieldOpen]}
      >
        <Text style={selected ? styles.value : styles.placeholder}>{selected ? formatLongDate(value) : `${label}: ${placeholder}`}</Text>
        <Text style={styles.chev}>{open ? "▲" : "▼"}</Text>
      </Pressable>

      {open && (
        <View style={styles.panel}>
          <View style={styles.wheels}>
            <Wheel label="Day" width={64} items={days} index={draft.day - 1} onIndex={(i) => update({ ...draft, day: i + 1 })} />
            <Wheel label="Month" width={120} items={MONTH_NAMES} index={draft.month - 1} onIndex={(i) => update({ ...draft, month: i + 1 })} />
            <Wheel label="Year" width={84} items={years.map(String)} index={Math.max(0, years.indexOf(draft.year))}
              onIndex={(i) => update({ ...draft, year: years[i] ?? draft.year })} />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Done, ${formatLongDate(toIsoDate(draft))}`}
            onPress={() => {
              onChange(toIsoDate(draft));
              setOpen(false);
            }}
            style={styles.done}
          >
            <Text style={styles.doneText}>Done · {formatLongDate(toIsoDate(draft))}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 10 },
  field: {
    height: 46, borderRadius: 12, borderWidth: 1, borderColor: colors.hairline, backgroundColor: colors.white,
    paddingHorizontal: 14, flexDirection: "row", alignItems: "center", justifyContent: "space-between",
  },
  fieldOpen: { borderColor: colors.accent400 },
  value: { color: colors.text, fontSize: 14 },
  placeholder: { color: colors.textFaint, fontSize: 14 },
  chev: { color: colors.textFaint, fontSize: 10 },
  panel: {
    marginTop: 8, borderRadius: 14, borderWidth: 1, borderColor: colors.hairline, backgroundColor: colors.white, padding: 10,
  },
  wheels: { flexDirection: "row", justifyContent: "center", gap: 10 },
  wheelLabel: { textAlign: "center", color: colors.textFaint, fontSize: 11, fontWeight: "600", marginBottom: 4 },
  wheelBox: { height: ITEM_H * VISIBLE, overflow: "hidden" },
  band: {
    position: "absolute", left: 0, right: 0, top: PAD, height: ITEM_H, borderRadius: 10, backgroundColor: colors.bgTint,
    borderWidth: 1, borderColor: colors.accent300,
  },
  item: { height: ITEM_H, alignItems: "center", justifyContent: "center" },
  itemText: { color: colors.textFaint, fontSize: 15 },
  itemTextOn: { color: colors.text, fontSize: 17, fontWeight: "700" },
  done: { marginTop: 10, height: 44, borderRadius: 12, backgroundColor: colors.accent700, alignItems: "center", justifyContent: "center" },
  doneText: { color: colors.white, fontSize: 14, fontWeight: "700" },
});
