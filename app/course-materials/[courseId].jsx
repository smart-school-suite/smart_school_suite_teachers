import * as DocumentPicker from "expo-document-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import Plus from "lucide-react-native/icons/plus";
import { useDeferredValue, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { Back } from "../../assets/icons/Back";
import MaterialCard from "../../components/material/MaterialCard";
import UploadCard from "../../components/material/UploadCard";
import { MaterialsSkeleton } from "../../components/skeleton/SemesterScreenSkeleton";
import Button from "../../components/ui/Button";
import { EmptyState, QueryError } from "../../components/ui/QueryState";
import SearchField from "../../components/ui/SearchField";
import { useMaterials, useMaterialUploads } from "../../hooks/api/material/useMaterials";
import { discardFile, sizeOf } from "../../services/materialFile";
import { materialUploads } from "../../services/materialUploads";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useStatusBarFor } from "../../theme/useStatusBarFor";
import { allMaterials, FILE_TYPES, readyFile } from "../../utils/materials";

// Shorter lists than this don't need a search box.
const SEARCH_FROM = 8;

/** What a course's teachers have shared with its students, and a way to add more. */
export default function CourseMaterialsPage() {
  return (
    <ThemeScope>
      <CourseMaterials />
    </ThemeScope>
  );
}

const edit = (material) => SheetManager.show("material-form-sheet", { payload: { material } });
const open = (material) => SheetManager.show("material-sheet", { payload: { material, onEdit: edit } });

function CourseMaterials() {
  const { courseId, title } = useLocalSearchParams();
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  useStatusBarFor(c);
  const user = useSelector((state) => state.auth.user);
  const [query, setQuery] = useState("");
  const search = useDeferredValue(query.trim());
  const list = useMaterials(user?.id, courseId, search);
  const uploads = useMaterialUploads(courseId);
  const [problem, setProblem] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const materials = allMaterials(list.data?.pages);
  const first = list.data?.pages[0]?.meta;
  const total = first?.pagination?.total ?? 0;
  const searchable = query !== "" || total > SEARCH_FROM;

  // The picker refuses to open twice.
  const picking = useRef(false);
  const add = async () => {
    if (picking.current) return;
    picking.current = true;
    setProblem(null);
    try {
      const picked = await DocumentPicker.getDocumentAsync({ type: Object.values(FILE_TYPES), copyToCacheDirectory: true });
      const asset = picked.canceled ? null : picked.assets?.[0];
      if (!asset) return;
      const ready = readyFile({ ...asset, size: sizeOf(asset) }, first?.limits);
      if (ready.problem) {
        discardFile(asset);
        return setProblem(ready.problem);
      }
      let sent = false;
      SheetManager.show("material-form-sheet", {
        payload: {
          file: ready.file,
          onUpload: (details) => {
            sent = true;
            materialUploads.add({ ...details, courseId, file: ready.file });
          },
        },
        onClose: () => sent || discardFile(ready.file),
      });
    } catch {
      setProblem("The file could not be opened. Please choose it again.");
    } finally {
      picking.current = false;
    }
  };

  const refresh = async () => {
    setRefreshing(true);
    await list.refetch();
    setRefreshing(false);
  };

  const nothing = list.isError ? (
    <QueryError error={list.error} onRetry={list.refetch} />
  ) : list.isPending ? (
    <MaterialsSkeleton />
  ) : search ? (
    <EmptyState title="Nothing found" message={`No material matches “${search}”.`} />
  ) : uploads.length ? null : (
    <EmptyState title="Nothing shared yet" message="Add notes, slides or exercises for your students to download." />
  );

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <FlatList
        data={list.isError && !materials.length ? [] : materials}
        keyExtractor={(m) => m.id}
        renderItem={({ item }) => <MaterialCard material={item} onPress={() => open(item)} />}
        ListHeaderComponent={
          <View style={{ gap: 16 }}>
            <Header title={title} />
            {searchable ? <SearchField value={query} onChangeText={setQuery} placeholder="Search materials" /> : null}
            {uploads.map((upload) => (
              <UploadCard
                key={upload.key}
                upload={upload}
                onRetry={() => materialUploads.retry(upload.key)}
                onDismiss={() => materialUploads.dismiss(upload.key)}
              />
            ))}
          </View>
        }
        ListEmptyComponent={nothing}
        ListFooterComponent={list.isFetchingNextPage ? <ActivityIndicator color={c.primary} /> : null}
        onEndReached={() => list.hasNextPage && !list.isFetchingNextPage && list.fetchNextPage()}
        onEndReachedThreshold={0.5}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.primary} colors={[c.primary]} />}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
      />
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        {problem ? (
          <Text style={styles.error} accessibilityRole="alert">
            {problem}
          </Text>
        ) : null}
        <Button label="Add material" icon={Plus} onPress={add} />
      </View>
    </SafeAreaView>
  );
}

function Header({ title }) {
  const router = useRouter();
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/Course"));
  return (
    <View style={{ gap: 4 }}>
      <Pressable onPress={goBack} hitSlop={12} accessibilityRole="button" accessibilityLabel="Go back" style={styles.back}>
        <Back width={24} height={24} color={c.textPrimary} />
      </Pressable>
      <Text style={styles.title} accessibilityRole="header">
        Learning materials
      </Text>
      {title ? (
        <Text style={styles.meta} numberOfLines={2}>
          {title}
        </Text>
      ) : null}
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.page },
    list: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 24, gap: 12 },
    back: { width: 32, height: 32, justifyContent: "center", marginBottom: 4 },
    title: { fontFamily: "Poppins_700Bold", fontSize: 26, lineHeight: 36, color: c.textPrimary },
    meta: { fontFamily: "Poppins_500Medium", fontSize: 14, lineHeight: 21, color: c.textSecondary },
    footer: {
      gap: 10,
      paddingTop: 12,
      paddingHorizontal: 20,
      backgroundColor: c.card,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.border,
    },
    error: { fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 19, color: c.dangerStrong },
  });
