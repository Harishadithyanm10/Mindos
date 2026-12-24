import { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  TextInput,
  View
} from 'react-native';
import { router } from 'expo-router';
import Animated, {
  LinearTransition,
  ReduceMotion
} from 'react-native-reanimated';
import {
  ArrowLeft,
  ArrowDownUp,
  BriefcaseBusiness,
  CalendarClock,
  MapPin,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react-native';
import { EmptyState } from '@/components/common/EmptyState';
import { RowSkeleton } from '@/components/common/RowSkeleton';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppText } from '@/components/ui/AppText';
import { ApplicationEditorModal } from '@/features/career/components/ApplicationEditorModal';
import {
  applicationStatuses,
  type ApplicationSort,
  type ApplicationStatus,
  type JobApplication,
} from '@/features/career/types/application.types';
import { useApplicationStore } from '@/stores/applicationStore';
import { useThemeColors } from '@/theme/useThemeColors';
import { getLocalDateKey } from '@/utils/dates';

type StatusFilter = 'All' | ApplicationStatus;

function daysUntil(value: string): number | null {
  const today = getLocalDateKey(new Date());
  if (!value) return null;
  const start = new Date(`${today}T12:00:00`);
  const deadline = new Date(`${value}T12:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(deadline.getTime())) {
    return null;
  }
  return Math.round((deadline.getTime() - start.getTime()) / 86400000);
}

function formatShortDate(value: string | null): string {
  if (!value) return 'Date not set';
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function statusColor(
  status: ApplicationStatus,
  colors: ReturnType<typeof useThemeColors>['colors'],
): string {
  if (status === 'Offer') return colors.success;
  if (status === 'Rejected' || status === 'Withdrawn') return colors.muted;
  if (status === 'Interview' || status === 'Assessment') return colors.secondary;
  return colors.primary;
}

export default function CareerScreen() {
  const applications = useApplicationStore((state) => state.applications);
  const isLoading = useApplicationStore((state) => state.isLoading);
  const error = useApplicationStore((state) => state.error);
  const listenToApplications = useApplicationStore(
    (state) => state.listenToApplications,
  );
  const userId = useApplicationStore((state) => state.userId);
  const { colors } = useThemeColors();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [countryFilter, setCountryFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<ApplicationSort>('updated');
  const [editorVisible, setEditorVisible] = useState(false);

  const countries = useMemo(
    () =>
      [...new Set(applications.map((application) => application.country))]
        .filter(Boolean)
        .sort(),
    [applications],
  );
  const filteredApplications = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return applications
      .filter(
        (application) =>
          statusFilter === 'All' || application.status === statusFilter,
      )
      .filter(
        (application) =>
          !countryFilter || application.country === countryFilter,
      )
      .filter(
        (application) =>
          !search ||
          application.company.toLocaleLowerCase().includes(search) ||
          application.jobTitle.toLocaleLowerCase().includes(search) ||
          application.country.toLocaleLowerCase().includes(search),
      )
      .sort((left, right) => {
        if (sortBy === 'deadline') {
          return (
            (left.deadline ?? '9999-12-31').localeCompare(
              right.deadline ?? '9999-12-31',
            ) || right.updatedAt.localeCompare(left.updatedAt)
          );
        }
        if (sortBy === 'applicationDate') {
          return (
            (right.applicationDate ?? '').localeCompare(
              left.applicationDate ?? '',
            ) || right.updatedAt.localeCompare(left.updatedAt)
          );
        }
        return right.updatedAt.localeCompare(left.updatedAt);
      });
  }, [applications, countryFilter, query, sortBy, statusFilter]);

  const upcomingDeadlines = useMemo(
    () =>
      applications
        .filter((application) => {
          const days = application.deadline
            ? daysUntil(application.deadline)
            : null;
          return (
            days !== null &&
            days >= 0 &&
            days <= 30 &&
            application.status !== 'Rejected' &&
            application.status !== 'Withdrawn' &&
            application.status !== 'Offer'
          );
        })
        .sort((left, right) =>
          (left.deadline ?? '').localeCompare(right.deadline ?? ''),
        )
        .slice(0, 3),
    [applications],
  );

  const inProgressCount = applications.filter(
    (application) =>
      !['Rejected', 'Withdrawn', 'Offer'].includes(application.status),
  ).length;
  const interviewCount = applications.filter(
    (application) => application.status === 'Interview',
  ).length;
  const offerCount = applications.filter(
    (application) => application.status === 'Offer',
  ).length;

  const cycleSort = () => {
    setSortBy((current) =>
      current === 'updated'
        ? 'applicationDate'
        : current === 'applicationDate'
          ? 'deadline'
          : 'updated',
    );
  };
  const sortLabel =
    sortBy === 'updated'
      ? 'Recently updated'
      : sortBy === 'applicationDate'
        ? 'Application date'
        : 'Deadline';

  const renderApplication = ({ item, index }: { item: JobApplication; index: number }) => {
    const color = statusColor(item.status, colors);
    const deadlineDays = item.deadline ? daysUntil(item.deadline) : null;
    return (
      <Animated.View
        layout={LinearTransition.springify().reduceMotion(ReduceMotion.System)}
      >
        <Pressable
          onPress={() =>
            router.push({ pathname: '/career/[id]', params: { id: item.id } })
          }
          accessibilityRole="button"
          accessibilityLabel={`${item.jobTitle} at ${item.company}, ${item.status}`}
          className="rounded-xl border p-4"
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
          }}
        >
          <View className="flex-row items-start justify-between gap-3">
            <View className="min-w-0 flex-1">
              <AppText className="text-sm font-semibold" numberOfLines={1}>
                {item.jobTitle}
              </AppText>
              <AppText tone="secondary" className="mt-1 text-xs" numberOfLines={1}>
                {item.company}
              </AppText>
            </View>
            <View
              className="rounded-full border px-2.5 py-1.5"
              style={{
                backgroundColor: `${color}18`,
                borderColor: `${color}55`,
              }}
            >
              <AppText style={{ color }} className="text-xs font-semibold">
                {item.status}
              </AppText>
            </View>
          </View>
          <View className="mt-3 flex-row items-center justify-between gap-2">
            <View className="flex-row min-w-0 flex-1 items-center gap-1">
              <MapPin color={colors.muted} size={12} />
              <AppText tone="muted" className="text-xs" numberOfLines={1}>
                {[item.city, item.country].filter(Boolean).join(', ')}
              </AppText>
              {item.employmentType ? (
                <AppText tone="muted" className="text-xs">
                  · {item.employmentType}
                </AppText>
              ) : null}
            </View>
            {item.deadline ? (
              <AppText
                tone={deadlineDays !== null && deadlineDays <= 3 ? 'danger' : 'muted'}
                className="text-xs font-medium"
              >
                {deadlineDays === 0
                  ? 'Due today'
                  : deadlineDays !== null && deadlineDays > 0
                    ? `${deadlineDays}d left`
                    : formatShortDate(item.deadline)}
              </AppText>
            ) : null}
          </View>
        </Pressable>
      </Animated.View>
    );
  };

  return (
    <ScreenContainer scrollable={false} edges={['top', 'right', 'bottom', 'left']}>
      <Animated.View
      >
        <View className="mb-4 flex-row items-center justify-between">
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            className="h-10 w-10 items-center justify-center rounded-full border"
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
            }}
          >
            <ArrowLeft color={colors.text} size={18} />
          </Pressable>
          <Pressable
            onPress={() => setEditorVisible(true)}
            accessibilityRole="button"
            accessibilityLabel="Add job application"
            className="h-11 flex-row items-center gap-2 rounded-full px-4"
            style={{ backgroundColor: colors.primary }}
          >
            <Plus color={colors.onPrimary} size={17} />
            <AppText tone="inverse" className="text-sm font-semibold">
              Add role
            </AppText>
          </Pressable>
        </View>
        <AppText
          tone="accent"
          className="text-xs font-semibold"
        >
          Career workspace
        </AppText>
        <AppText className="mt-1.5 text-[34px] font-bold tracking-[-1.3px]">
          Applications
        </AppText>
        <AppText tone="muted" className="mt-1 text-sm">
          Keep every opportunity moving forward.
        </AppText>
      </Animated.View>

      <View className="flex-row gap-2">
        {[
          { value: applications.length, label: 'Total' },
          { value: inProgressCount, label: 'Active' },
          { value: interviewCount, label: 'Interviews' },
          { value: offerCount, label: 'Offers' },
        ].map((stat, index) => (
          <View
            key={stat.label}
            className="min-w-0 flex-1 rounded-xl border px-2 py-3"
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
            }}
          >
            <View className="mb-2 h-7 w-7 items-center justify-center rounded-lg"
              style={{ backgroundColor: index === 3 ? colors.successSoft : colors.accentSoft }}>
              <Sparkles
                color={index === 3 ? colors.success : colors.primary}
                size={14}
              />
            </View>
            <AppText className="text-lg font-bold">{stat.value}</AppText>
            <AppText tone="muted" className="mt-0.5 text-xs">
              {stat.label}
            </AppText>
          </View>
        ))}
      </View>

      <View
        className="h-12 flex-row items-center gap-3 rounded-lg border px-4"
        style={{ backgroundColor: colors.surface, borderColor: colors.border }}
      >
        <Search color={colors.muted} size={17} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search company, role, country"
          placeholderTextColor={colors.muted}
          accessibilityLabel="Search career applications"
          returnKeyType="search"
          style={{ color: colors.text, flex: 1 }}
          className="text-sm"
        />
      </View>

      <View className="flex-row items-center justify-between">
        <AppText className="text-sm font-semibold">Application status</AppText>
        <Pressable
          onPress={cycleSort}
          accessibilityRole="button"
          accessibilityLabel={`Sort applications, currently ${sortLabel}`}
          className="flex-row items-center gap-1.5"
        >
          <ArrowDownUp color={colors.secondary} size={14} />
          <AppText tone="secondary" className="text-xs font-medium">
            {sortLabel}
          </AppText>
        </Pressable>
      </View>

      <FlatList
        horizontal
        data={['All', ...applicationStatuses] as StatusFilter[]}
        keyExtractor={(item) => item}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
        renderItem={({ item }) => {
          const selected = statusFilter === item;
          return (
            <Pressable
              onPress={() => setStatusFilter(item)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              className="rounded-full border px-3 py-2"
              style={{
                backgroundColor: selected ? colors.accentSoft : 'transparent',
                borderColor: selected ? colors.primary : colors.border,
              }}
            >
              <AppText
                tone={selected ? 'primary' : 'muted'}
                className="text-xs font-semibold"
              >
                {item}
              </AppText>
            </Pressable>
          );
        }}
      />

      {countries.length ? (
        <FlatList
          horizontal
          data={countries}
          keyExtractor={(item) => item}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
          renderItem={({ item }) => {
            const selected = countryFilter === item;
            return (
              <Pressable
                onPress={() => setCountryFilter(selected ? null : item)}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                className="rounded-full border px-3 py-2"
                style={{
                  backgroundColor: selected ? colors.surfaceSecondary : 'transparent',
                  borderColor: selected ? colors.secondary : colors.border,
                }}
              >
                <AppText
                  tone={selected ? 'secondary' : 'muted'}
                  className="text-xs font-medium"
                >
                  {item}
                </AppText>
              </Pressable>
            );
          }}
        />
      ) : null}

      {upcomingDeadlines.length ? (
        <View>
          <View className="mb-2 flex-row items-center gap-2">
            <CalendarClock color={colors.warning} size={15} />
            <AppText className="text-sm font-semibold">Coming up</AppText>
          </View>
          <FlatList
            horizontal
            data={upcomingDeadlines}
            keyExtractor={(item) => `deadline-${item.id}`}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 9 }}
            renderItem={({ item }) => (
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: '/career/[id]',
                    params: { id: item.id },
                  })
                }
                className="w-56 rounded-xl border p-3"
                style={{
                  backgroundColor: colors.surfaceSecondary,
                  borderColor: colors.border,
                }}
              >
                <AppText className="text-xs font-semibold" numberOfLines={1}>
                  {item.company} · {item.jobTitle}
                </AppText>
                <AppText tone="warning" className="mt-1.5 text-xs">
                  Deadline · {formatShortDate(item.deadline)}
                </AppText>
              </Pressable>
            )}
          />
        </View>
      ) : null}

      {error ? (
        <View className="flex-row items-center justify-between rounded-xl border px-4 py-3"
          style={{ backgroundColor: colors.surface, borderColor: colors.danger }}>
          <AppText tone="danger" accessibilityRole="alert" className="flex-1 pr-3 text-xs">
            {error}
          </AppText>
          {userId ? (
            <Pressable onPress={() => listenToApplications(userId)}>
              <AppText tone="accent" className="text-xs font-semibold">
                Retry
              </AppText>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <View className="flex-row items-center justify-between">
        <View>
          <AppText className="text-base font-semibold">Your pipeline</AppText>
          <AppText tone="muted" className="mt-0.5 text-xs">
            {filteredApplications.length} opportunities
          </AppText>
        </View>
        <BriefcaseBusiness color={colors.muted} size={17} />
      </View>

      {isLoading ? (
        <RowSkeleton rows={5} label="Loading your applications" />
      ) : (
        <FlatList
          data={filteredApplications}
          keyExtractor={(item) => item.id}
          renderItem={renderApplication}
          contentContainerStyle={{
            flexGrow: 1,
            gap: 10,
            paddingBottom: 24,
          }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <EmptyState
              icon={BriefcaseBusiness}
              title={
                query || statusFilter !== 'All' || countryFilter
                  ? 'No matching opportunities'
                  : 'Your next chapter starts here'
              }
              description={
                query || statusFilter !== 'All' || countryFilter
                  ? 'Adjust your search or filters to see more.'
                  : 'Track roles, interviews, and deadlines in one calm workspace.'
              }
              actionLabel={
                !query && statusFilter === 'All' && !countryFilter
                  ? 'Add an application'
                  : undefined
              }
              onActionPress={() => setEditorVisible(true)}
            />
          }
        />
      )}

      <ApplicationEditorModal
        visible={editorVisible}
        onClose={() => setEditorVisible(false)}
      />
    </ScreenContainer>
  );
}
