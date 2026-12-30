import RotateCw from "lucide-react-native/icons/rotate-cw";
import X from "lucide-react-native/icons/x";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { fileSize } from "../../utils/materials";
import FileTile from "./FileTile";

const stateLine = (upload) => {
  switch (upload.status) {
    case "preparing":
      return "Preparing…";
    case "uploading":
      return `Uploading ${Math.round(upload.progress * 100)}% of ${fileSize(upload.file.size)}`;
    case "verifying":
      return "Checking the file…";
    case "completed":
      return "Added";
    default:
      return upload.error;
  }
};

function RoundButton({ Icon, label, onPress }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.round, pressed && { backgroundColor: c.pressed }]}
    >
      <Icon size={20} color={c.textPrimary} />
    </Pressable>
  );
}

/** A file on its way: how far it is, or what went wrong and a way to try again. */
export default function UploadCard({ upload, onRetry, onDismiss }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const failed = upload.status === "failed";
  const done = upload.status === "completed";
  const percent = Math.round(upload.progress * 100);
  return (
    <View style={[styles.card, failed && { borderColor: c.dangerBorder }]}>
      <View style={styles.row}>
        <FileTile extension={upload.file.extension} />
        <View style={styles.copy}>
          <Text style={styles.title} numberOfLines={1}>
            {upload.title}
          </Text>
          <Text
            style={[styles.line, failed && { color: c.dangerStrong }, done && { color: c.successText }]}
            accessibilityRole={failed ? "alert" : undefined}
          >
            {stateLine(upload)}
          </Text>
        </View>
        {failed && upload.canRetry ? <RoundButton Icon={RotateCw} label={`Try again: ${upload.title}`} onPress={onRetry} /> : null}
        {upload.status === "verifying" || done ? null : (
          <RoundButton Icon={X} label={failed ? `Remove ${upload.title}` : `Cancel ${upload.title}`} onPress={onDismiss} />
        )}
      </View>
      {failed ? null : (
        <View style={styles.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: percent }}>
          <View style={[styles.fill, { width: `${percent}%` }, done && { backgroundColor: c.success }]} />
        </View>
      )}
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    card: { gap: 14, padding: 16, borderRadius: 20, borderWidth: 1, borderColor: c.primaryBorder, backgroundColor: c.card },
    row: { flexDirection: "row", alignItems: "center", gap: 14 },
    copy: { flex: 1, minWidth: 0, gap: 2 },
    title: { fontFamily: "Poppins_600SemiBold", fontSize: 16, lineHeight: 23, color: c.textPrimary },
    line: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 19, color: c.textSecondary },
    round: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: c.chip },
    track: { height: 6, borderRadius: 3, backgroundColor: c.primaryTrack, overflow: "hidden" },
    fill: { height: 6, borderRadius: 3, backgroundColor: c.primary },
  });
