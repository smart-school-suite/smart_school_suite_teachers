import { useState } from "react";
import { StyleSheet, Switch, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import FileTile from "../../components/material/FileTile";
import Button from "../../components/ui/Button";
import Sheet from "../../components/ui/Sheet";
import TextField from "../../components/ui/TextField";
import { useUpdateMaterial } from "../../hooks/api/material/useMaterials";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { fileSize, titleFrom } from "../../utils/materials";
import { getApiErrorMessage } from "../../utils/safe";

/**
 * The title and description of a material, and whether students see it.
 * Payload: { file, onUpload({ title, description, publish }) } for a new one,
 * or { material } to edit one.
 */
export default function MaterialFormSheet({ sheetId, payload }) {
  const { file, material, onUpload } = payload ?? {};
  const [title, setTitle] = useState(material?.title ?? titleFrom(file?.name));
  const [description, setDescription] = useState(material?.description ?? "");
  const [publish, setPublish] = useState(material ? material.status === "published" : true);
  const update = useUpdateMaterial();
  const close = () => SheetManager.hide(sheetId);

  const submit = () => {
    const details = { title: title.trim(), description: description.trim() || null };
    if (!material) {
      onUpload?.({ ...details, publish });
      close();
      return;
    }
    update.mutate({ id: material.id, ...details, published: publish }, { onSuccess: close });
  };

  return (
    <Sheet
      id={sheetId}
      title={material ? "Edit material" : "Add material"}
      footer={
        <>
          {update.isError ? <ErrorText>{getApiErrorMessage(update.error)}</ErrorText> : null}
          <Button label={material ? "Save" : "Upload"} onPress={submit} disabled={!title.trim()} busy={update.isPending} />
        </>
      }
    >
      {file ? <FileRow file={file} /> : null}
      <TextField label="Title" value={title} onChangeText={setTitle} placeholder="Week 1: Introduction" maxLength={150} />
      <TextField
        label="Description (optional)"
        value={description}
        onChangeText={setDescription}
        placeholder="What students should do with it"
        maxLength={2000}
        lines={3}
      />
      <PublishRow value={publish} onChange={setPublish} />
    </Sheet>
  );
}

function ErrorText({ children }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Text style={styles.error} accessibilityRole="alert">
      {children}
    </Text>
  );
}

function FileRow({ file }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.row}>
      <FileTile extension={file.extension} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.name} numberOfLines={1}>
          {file.name}
        </Text>
        <Text style={styles.hint}>{fileSize(file.size)}</Text>
      </View>
    </View>
  );
}

function PublishRow({ value, onChange }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.row}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.name}>Show to students</Text>
        <Text style={styles.hint}>{value ? "Students of this course can download it." : "Only you see it, until you turn this on."}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        accessibilityLabel="Show to students"
        trackColor={{ false: c.border, true: c.primary }}
        thumbColor="#ffffff"
        activeThumbColor="#ffffff"
        ios_backgroundColor={c.border}
      />
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", gap: 14 },
    name: { fontFamily: "Poppins_600SemiBold", fontSize: 15, lineHeight: 22, color: c.textPrimary },
    hint: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 19, color: c.textSecondary },
    error: { fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 19, color: c.dangerStrong },
  });
