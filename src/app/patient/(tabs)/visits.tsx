import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Linking, Pressable, RefreshControl, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useInfiniteQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query';

import { attachVisitRx, deleteVisitRx, medicalHistory, saveReview, type Paged, type ReviewPatch, type Visit, type VisitReview } from '@/api/reviews';
import { AccessRequests } from '@/components/AccessRequests';
import { FollowUpSheet } from '@/components/FollowUpSheet';
import { capturePrescription, choosePhotoSource, PermissionDenied, type PhotoSource } from '@/native/prescriptionPhoto';
import { bnDigits, dayLabel, todayISO } from '@/i18n/format';
import { patient } from '@/i18n/strings';
import { fonts, usePalette } from '@/theme';
import { ask as showNotice, HomeHeader, Card, Chip, Choice, Desk, Empty, Groove, Icon, Key, SnackbarHost, Text, useSnack } from '@/ui';

const t = patient.visits;
type Pages = InfiniteData<Paged<Visit>, number>;

/**
 * The patient's finished visits, newest first: review status, prescriptions,
 * and the follow-up the doctor asked for. Push deep links land here with
 * `?review=<id>` (open that visit's form) or `?followup=<id>` (open booking).
 */
export default function Visits() {
  const p = usePalette();
  const router = useRouter();
  const qc = useQueryClient();
  const show = useSnack((s) => s.show);
  const params = useLocalSearchParams<{ review?: string; followup?: string }>();
  const [open, setOpen] = useState<string | null>(params.review ?? null);
  const [followUpFor, setFollowUpFor] = useState<string | null>(params.followup ?? null);

  const q = useInfiniteQuery({
    queryKey: ['visits'],
    queryFn: ({ pageParam }) => medicalHistory(pageParam),
    initialPageParam: 1,
    getNextPageParam: (last, _all, page) => (last.next ? page + 1 : undefined),
  });
  const visits = q.data?.pages.flatMap((pg) => pg.results) ?? [];

  /** Write a server response for one visit back into the cached pages. */
  const patchVisit = (id: string, fn: (v: Visit) => Visit) =>
    qc.setQueryData<Pages>(['visits'], (d) => (d ? { ...d, pages: d.pages.map((pg) => ({ ...pg, results: pg.results.map((v) => (v.appointment_id === id ? fn(v) : v)) })) } : d));

  return (
    <Desk>
      {q.isLoading ? (
        <>
          <HomeHeader title={t.title} />
          <ActivityIndicator style={{ marginTop: 40 }} color={p.tint} />
        </>
      ) : (
        <FlatList
          ListHeaderComponent={
            <>
              <HomeHeader title={t.title} />
              <AccessRequests />
            </>
          }
          refreshControl={
            <RefreshControl
              refreshing={q.isRefetching && !q.isFetchingNextPage}
              onRefresh={() => {
                void q.refetch();
                void qc.invalidateQueries({ queryKey: ['history-access'] });
              }}
              tintColor={p.tint}
            />
          }
          data={visits}
          keyExtractor={(v) => v.appointment_id}
          contentContainerStyle={{ paddingTop: 4, paddingBottom: 48, gap: 14 }}
          ListEmptyComponent={<Empty>{q.error instanceof Error ? q.error.message : t.empty}</Empty>}
          onEndReachedThreshold={0.4}
          onEndReached={() => q.hasNextPage && !q.isFetchingNextPage && q.fetchNextPage()}
          ListFooterComponent={q.isFetchingNextPage ? <ActivityIndicator style={{ margin: 16 }} color={p.tint} /> : undefined}
          renderItem={({ item }) => (
            <VisitCard
              v={item}
              open={open === item.appointment_id}
              onToggle={() => setOpen((o) => (o === item.appointment_id ? null : item.appointment_id))}
              onReview={(review) => patchVisit(item.appointment_id, (v) => ({ ...v, review }))}
              onRx={(prescriptions, added = true) => {
                patchVisit(item.appointment_id, (v) => ({ ...v, prescriptions }));
                if (added) show({ message: t.rxAdded });
              }}
              onFollowUp={() => setFollowUpFor(item.appointment_id)}
            />
          )}
        />
      )}

      <FollowUpSheet
        appointmentId={followUpFor}
        onClose={() => setFollowUpFor(null)}
        onBooked={(a, wasAlready) => {
          const source = followUpFor;
          if (source) patchVisit(source, (v) => ({ ...v, can_book_follow_up: false }));
          void qc.invalidateQueries({ queryKey: ['patient-upcoming'] });
          if (!wasAlready) show({ message: patient.followUp.snack(bnDigits(a.serial_number)) });
          router.push({ pathname: '/patient/ticket/[id]', params: { id: a.id } });
        }}
      />
      <SnackbarHost />
    </Desk>
  );
}

function VisitCard({
  v,
  open,
  onToggle,
  onReview,
  onRx,
  onFollowUp,
}: {
  v: Visit;
  open: boolean;
  onToggle: () => void;
  onReview: (r: VisitReview) => void;
  onRx: (rx: Visit['prescriptions'], added?: boolean) => void;
  onFollowUp: () => void;
}) {
  const p = usePalette();
  const reviewed = !!v.review?.form1_submitted_at;
  const followUpAhead = v.follow_up_date && v.follow_up_date >= todayISO();

  return (
    <Card>
      <View style={{ padding: 14, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text size={13} tone="label2">
              {dayLabel(v.appointment_date, 'bn')}
            </Text>
            <Text size={16.5} weight="semibold" numberOfLines={2}>
              {v.doctor_name}
            </Text>
            {v.chamber_name ? (
              <Text size={13.5} tone="label2" numberOfLines={1}>
                {v.chamber_name}
              </Text>
            ) : null}
          </View>
          <Chip label={reviewed ? patient.reviewGiven : patient.reviewDue} tone={reviewed ? 'ok' : 'warn'} check={reviewed} />
        </View>

        {v.follow_up_date ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
            <Icon name="repeat" size={16} color={followUpAhead ? p.tint : p.label3} />
            <Text size={14} tone={followUpAhead ? 'tint' : 'label2'} weight="medium">
              {t.followUpOn(dayLabel(v.follow_up_date, 'bn'))}
            </Text>
          </View>
        ) : null}
      </View>

      <Prescriptions v={v} onRx={onRx} />

      <Groove inset={0} />
      <View style={{ padding: 12, gap: 10 }}>
        {v.can_book_follow_up ? <Key label={t.bookFollowUp} trailing="next" onPress={onFollowUp} /> : null}
        <Key variant={reviewed ? 'plain' : 'tonal'} label={open ? t.hideReview : reviewed ? t.seeReview : t.giveReview} trailing={open ? 'cd' : 'cr'} onPress={onToggle} />
      </View>

      {open ? <ReviewForm id={v.appointment_id} initial={v.review} onSaved={onReview} /> : null}
    </Card>
  );
}

function Prescriptions({ v, onRx }: { v: Visit; onRx: (rx: Visit['prescriptions'], added?: boolean) => void }) {
  const p = usePalette();
  const [busy, setBusy] = useState(false);

  async function add(source: PhotoSource) {
    setBusy(true);
    try {
      const fileId = await capturePrescription(source);
      if (fileId) {
        const r = await attachVisitRx(v.appointment_id, [fileId]);
        // The attach response lists the patient's own photos; keep the doctor's too.
        onRx([...r.prescriptions, ...v.prescriptions.filter((x) => x.from_doctor)]);
      }
    } catch (e) {
      showNotice(e instanceof PermissionDenied ? t.permission : t.rxFailed);
    } finally {
      setBusy(false);
    }
  }

  async function ask() {
    const source = await choosePhotoSource({ title: t.addRx, camera: t.rxCamera, library: t.rxGallery, cancel: patient.booking.cancel });
    if (source) await add(source);
  }

  return (
    <View style={{ paddingHorizontal: 14, paddingBottom: 14 }}>
      <Text size={13} weight="semibold" tone="label2" style={{ marginBottom: 8 }}>
        {t.rx}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {v.prescriptions.map((rx) => (
          <View key={rx.id}>
          <Pressable
            accessibilityRole="imagebutton"
            accessibilityLabel={rx.from_doctor ? `${t.rx}, ${t.rxFromDoctor}` : t.rx}
            disabled={!rx.url}
            onPress={() => rx.url && Linking.openURL(rx.url)}
            style={{ width: 64, height: 80, borderRadius: 10, backgroundColor: p.surface2, boxShadow: p.shadow.liftSm, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}
          >
            {rx.url && rx.content_type?.startsWith('image/') ? (
              <Image source={{ uri: rx.url }} style={{ width: 64, height: 80 }} resizeMode="cover" />
            ) : (
              <Icon name="file" color={p.label2} />
            )}
            {rx.from_doctor ? (
              <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: p.scrim, paddingVertical: 2 }}>
                <Text size={10} color="#fff" align="center" numberOfLines={1}>
                  {t.rxFromDoctorShort}
                </Text>
              </View>
            ) : null}
          </Pressable>
          {!rx.from_doctor ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="ছবিটা সরিয়ে দিন"
              hitSlop={8}
              onPress={() =>
                showNotice('প্রেসক্রিপশনের ছবিটা সরিয়ে দেবেন?', undefined, [
                  {
                    label: 'সরিয়ে দিন',
                    style: 'destructive',
                    onPress: async () => {
                      try {
                        await deleteVisitRx(v.appointment_id, rx.id);
                        onRx(v.prescriptions.filter((x) => x.id !== rx.id), false);
                      } catch (e) {
                        showNotice(e instanceof Error ? e.message : String(e));
                      }
                    },
                  },
                  { label: 'বাদ দিন', style: 'cancel' },
                ])
              }
              style={{ position: 'absolute', top: -6, right: -6, width: 24, height: 24, borderRadius: 12, backgroundColor: p.surface, boxShadow: p.shadow.liftSm, alignItems: 'center', justifyContent: 'center' }}
            >
              <Icon name="x" size={14} color={p.danger} />
            </Pressable>
          ) : null}
          </View>
        ))}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.addRx}
          onPress={ask}
          disabled={busy}
          style={({ pressed }) => ({
            width: 64,
            height: 80,
            borderRadius: 10,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 4,
            backgroundColor: p.surface,
            boxShadow: pressed ? p.shadow.well : `inset 0 0 0 1.5px ${p.sep}`,
          })}
        >
          {busy ? <ActivityIndicator color={p.tint} /> : <Icon name="camera" color={p.tint} />}
        </Pressable>
      </View>
      {!v.prescriptions.length ? (
        <Text size={13} tone="label3" style={{ marginTop: 6 }}>
          {t.addRx}
        </Text>
      ) : null}
    </View>
  );
}

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

/** Inline review: every tap saves on its own; there is no submit button. */
function ReviewForm({ id, initial, onSaved }: { id: string; initial: VisitReview | null; onSaved: (r: VisitReview) => void }) {
  const p = usePalette();
  const [r, setR] = useState<ReviewPatch>(() => ({
    chamber_experience_rating: initial?.chamber_experience_rating ?? null,
    is_recommended_to_others: initial?.is_recommended_to_others ?? null,
    cured_by_treatment: initial?.cured_by_treatment ?? null,
    followed_prescription: initial?.followed_prescription ?? null,
  }));
  const [comment, setComment] = useState(initial?.follow_up_comment ?? '');
  const [state, setState] = useState<SaveState>('idle');
  const lastComment = useRef(initial?.follow_up_comment ?? '');
  const seq = useRef(0);

  async function save(patch: ReviewPatch) {
    const mine = ++seq.current;
    setState('saving');
    try {
      const res = await saveReview(id, patch);
      onSaved(res.review);
      if (mine === seq.current) setState('saved');
    } catch {
      if (mine === seq.current) setState('error');
    }
  }

  function set<K extends keyof ReviewPatch>(key: K, value: ReviewPatch[K]) {
    const next = { ...r, [key]: value };
    // Getting better makes "did you follow it" moot; the server clears it too.
    if (key === 'cured_by_treatment' && value !== false) next.followed_prescription = null;
    setR(next);
    void save({ [key]: value });
  }

  // Comment saves after a pause in typing, and once more on blur.
  useEffect(() => {
    if (comment === lastComment.current) return;
    const h = setTimeout(() => {
      lastComment.current = comment;
      void save({ follow_up_comment: comment });
    }, 900);
    return () => clearTimeout(h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comment]);

  const status = state === 'saving' ? t.saving : state === 'saved' ? t.saved : state === 'error' ? t.saveFailed : null;

  return (
    <View style={{ paddingHorizontal: 14, paddingBottom: 16, gap: 4 }}>
      <Q label={t.rateQ} hint={t.rateHint} />
      <View accessibilityRole="radiogroup" accessibilityLabel={t.rateQ} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
          const on = r.chamber_experience_rating === n;
          return (
            <Pressable
              key={n}
              accessibilityRole="radio"
              accessibilityLabel={bnDigits(n)}
              accessibilityState={{ selected: on }}
              onPress={() => set('chamber_experience_rating', on ? null : n)}
              style={({ pressed }) => ({
                width: '18%',
                flexGrow: 1,
                height: 46,
                borderRadius: 12,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: on ? p.tint : p.surface,
                boxShadow: on ? p.shadow.keyLift : pressed ? p.shadow.well : p.shadow.liftSm,
              })}
            >
              <Text display size={18} color={on ? p.onTint : p.label}>
                {bnDigits(n)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Q label={t.recommendQ} />
      <Choice
        label={t.recommendQ}
        clearable
        value={r.is_recommended_to_others === null ? null : r.is_recommended_to_others ? 'yes' : 'no'}
        options={[
          { value: 'yes', label: t.yes },
          { value: 'no', label: t.no },
        ]}
        onChange={(v) => set('is_recommended_to_others', v === null ? null : v === 'yes')}
      />

      <Q label={t.curedQ} />
      <Choice
        label={t.curedQ}
        clearable
        value={r.cured_by_treatment === null ? null : r.cured_by_treatment ? 'yes' : 'no'}
        options={[
          { value: 'yes', label: t.curedYes },
          { value: 'no', label: t.curedNo },
        ]}
        onChange={(v) => set('cured_by_treatment', v === null ? null : v === 'yes')}
      />

      {r.cured_by_treatment === false ? (
        <>
          <Q label={t.followedQ} />
          <Choice
            label={t.followedQ}
            clearable
            value={r.followed_prescription ?? null}
            options={[
              { value: 'yes', label: t.yes },
              { value: 'no', label: t.no },
              { value: 'partial', label: t.partial },
            ]}
            onChange={(v) => set('followed_prescription', v)}
          />
        </>
      ) : null}

      <Q label={t.commentQ} />
      <TextInput
        value={comment}
        onChangeText={setComment}
        onBlur={() => {
          if (comment !== lastComment.current) {
            lastComment.current = comment;
            void save({ follow_up_comment: comment });
          }
        }}
        placeholder={t.commentPlaceholder}
        placeholderTextColor={p.label3}
        multiline
        accessibilityLabel={t.commentQ}
        style={{
          minHeight: 92,
          borderRadius: 14,
          backgroundColor: p.surface,
          boxShadow: p.shadow.well,
          padding: 12,
          textAlignVertical: 'top',
          fontFamily: fonts.bn.regular,
          fontSize: 15.5,
          color: p.label,
        }}
      />

      {status ? (
        <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 }}>
          {state === 'saved' ? <Icon name="check" size={16} color={p.ok} /> : null}
          <Text size={13.5} tone={state === 'error' ? 'danger' : state === 'saved' ? 'ok' : 'label2'}>
            {status}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

function Q({ label, hint }: { label: string; hint?: string }) {
  return (
    <View style={{ marginTop: 14, marginBottom: 8 }}>
      <Text size={15} weight="semibold">
        {label}
      </Text>
      {hint ? (
        <Text size={13} tone="label2">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}
