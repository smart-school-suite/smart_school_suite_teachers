import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import Button from "../../components/ui/Button";
import Sheet from "../../components/ui/Sheet";
import { useDeleteMaterial } from "../../hooks/api/material/useMaterials";
import { getMaterialLink } from "../../services/materials";
import { useThemedStyles } from "../../theme/ThemeScope";
import { materialLine } from "../../utils/materials";
import { getApiErrorMessage } from "../../utils/safe";

/** One material and what can be done with it. Payload: { material, onEdit }. */
export default function MaterialSheet({ sheetId, payload }) {
  const { material = {}, onEdit } = payload ?? {};
  const [deleting, setDeleting] = useState(false);
  const open = useMutation({ mutationFn: async () => Linking.openURL((await getMaterialLink(material.id)).url) });
  const remove = useDeleteMaterial();
  const close = () => SheetManager.hide(sheetId);

  if (deleting) {
    return (
      <Sheet
        id={sheetId}
        title="Delete this material?"
        subtitle={`Students can no longer download “${material.title}”. This can’t be undone.`}
        footer={
          <>
            <Problem error={remove.error} />
            <Button kind="danger" label="Delete" busy={remove.isPending} onPress={() => remove.mutate(material.id, { onSuccess: close })} />
            <Button kind="plain" label="Keep it" disabled={remove.isPending} onPress={() => setDeleting(false)} />
          </>
        }
      />
    );
  }

  return (
    <Sheet
      id={sheetId}
      title={material.title}
      subtitle={materialLine(material)}
      footer={
        <>
          <Problem error={open.error} />
          <Button label="Open file" busy={open.isPending} onPress={() => open.mutate()} />
          {material.can_manage ? (
            <View style={{ flexDirection: "row", gap: 10 }}>
              <Button
                kind="plain"
                label="Edit"
                style={{ flex: 1 }}
                onPress={async () => {
                  await close();
                  // A sheet shown while this one unmounts would vanish with it.
                  setTimeout(() => onEdit?.(material), 60);
                }}
              />
              <Button kind="danger" label="Delete" style={{ flex: 1 }} onPress={() => setDeleting(true)} />
            </View>
          ) : null}
        </>
      }
    >
      <Details material={material} />
    </Sheet>
  );
}

function Problem({ error }) {
  const styles = useThemedStyles(makeStyles);
  return error ? (
    <Text style={styles.error} accessibilityRole="alert">
      {error.response || error.isAxiosError ? getApiErrorMessage(error) : "This file could not be opened on this phone."}
    </Text>
  ) : null;
}

function Details({ material }) {
  const styles = useThemedStyles(makeStyles);
  const rows = [
    ["File", material.filename],
    ["Students", material.status === "draft" ? "Hidden from students" : "Can download it"],
    ["Shared by", material.can_manage ? null : material.uploaded_by?.name],
    ["For", [material.semester?.name, material.academic_year?.name].filter(Boolean).join(", ")],
  ].filter(([, value]) => value);
  return (
    <>
      {material.description ? (
        <Text style={styles.description} selectable>
          {material.description}
        </Text>
      ) : null}
      <View style={{ gap: 10 }}>
        {rows.map(([label, value]) => (
          <View key={label} style={styles.row}>
            <Text style={styles.label}>{label}</Text>
            <Text style={styles.value}>{value}</Text>
          </View>
        ))}
      </View>
    </>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    description: { fontFamily: "Poppins_400Regular", fontSize: 15, lineHeight: 23, color: c.textPrimary },
    row: { flexDirection: "row", gap: 16 },
    label: { width: 80, fontFamily: "Poppins_400Regular", fontSize: 14, lineHeight: 21, color: c.textSecondary },
    value: { flex: 1, fontFamily: "Poppins_500Medium", fontSize: 14, lineHeight: 21, color: c.textPrimary },
    error: { fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 19, color: c.dangerStrong },
  });
