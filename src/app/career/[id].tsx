import { useMemo, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  ArrowLeft,
  BriefcaseBusiness,
  CalendarDays,
  ChevronRight,
  ExternalLink,
  MapPin,
  Pencil,
  Trash2,
} from 'lucide-react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppText } from '@/components/ui/AppText';
import { ApplicationEditorModal } from '@/features/career/components/ApplicationEditorModal';
import {
  applicationStatuses,
  type JobApplication,
} from '@/features/career/types/application.types';
import { useApplicationStore } from '@/stores/applicationStore';
import { confirmAction, showToast } from '@/stores/feedbackStore';
import { useThemeColors } from '@/theme/useThemeColors';

function formatDate(value: string | null): string {
  if (!value) return 'Not set';
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  const { colors } = useThemeColors();
  return (
    <View className="flex-row items-start justify-between gap-4 py-3">
      <AppText tone="muted" className="text-xs">
        {label}
      </AppText>
      <AppText className="flex-1 text-right text-xs font-medium">
        {value}
      </AppText>
      <View
        className="absolute bottom-0 left-0 right-0 h-px"
        style={{ backgroundColor: colors.border }}
      />
    </View>
  );
}

export default function ApplicationDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const applications = useApplicationStore((state) => state.applications);
  const isLoading = useApplicationStore((state) => state.isLoading);
  const deleteApplication = useApplicationStore(
    (state) => state.deleteApplication,
  );
  const { colors } = useThemeColors();
  const [editorVisible, setEditorVisible] = useState(false);
  const application = useMemo(
    () => applications.find((item) => item.id === id),
    [applications, id],
  );

  const confirmDelete = (item: JobApplication) => {
    confirmAction({
      title: 'Delete application?',
      message: `${item.jobTitle} at ${item.company} will be permanently removed.`,
      confirmLabel: 'Delete application',
      destructive: true,
      successMessage: 'Application deleted',
      onConfirm: async () => {
        const deleted = await deleteApplication(item.id);
        if (deleted) router.back();
        return deleted;
      },
    });
  };

  const openUrl = (value: string | null) => {
    if (!value) return;
    void Linking.openURL(value).catch(() => {
      showToast('error', "Couldn't open that link. Check that the URL is still valid.");
    });
  };

  if (!application) {
    return (
      <ScreenContainer>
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
        <View className="flex-1 items-center justify-center">
          <AppText className="text-lg font-semibold">
            {isLoading ? 'Loading application…' : 'Application not found'}
          </AppText>
          <AppText tone="muted" className="mt-2 text-center text-sm">
            {isLoading
              ? 'Your career details are on their way.'
              : 'It may have been removed or belongs to another account.'}
          </AppText>
        </View>
      </ScreenContainer>
    );
  }

  const statusIndex = applicationStatuses.indexOf(application.status);
  const isTerminal =
    application.status === 'Rejected' || application.status === 'Withdrawn';
  const salaryLabel =
    application.salary === null
      ? 'Not specified'
      : `${application.currency ?? ''} ${application.salary.toLocaleString()}`;

  return (
    <ScreenContainer>
      <View
        className="flex-row items-center justify-between"
      >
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
        <View className="flex-row gap-2">
          <Pressable
            onPress={() => setEditorVisible(true)}
            accessibilityRole="button"
            accessibilityLabel="Edit application"
            className="h-10 w-10 items-center justify-center rounded-full border"
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
            }}
          >
            <Pencil color={colors.textSecondary} size={16} />
          </Pressable>
          <Pressable
            onPress={() => confirmDelete(application)}
            accessibilityRole="button"
            accessibilityLabel="Delete application"
            className="h-10 w-10 items-center justify-center rounded-full border"
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
            }}
          >
            <Trash2 color={colors.danger} size={16} />
          </Pressable>
        </View>
      </View>

      <View
        className="rounded-xl border p-5"
        style={{
          backgroundColor: colors.surface,
          borderColor: colors.border,
        }}
      >
        <View className="mb-4 h-12 w-12 items-center justify-center rounded-lg"
          style={{ backgroundColor: colors.accentSoft }}>
          <BriefcaseBusiness color={colors.primary} size={22} />
        </View>
        <AppText className="text-2xl font-bold tracking-tight">
          {application.jobTitle}
        </AppText>
        <AppText tone="secondary" className="mt-1 text-base font-semibold">
          {application.company}
        </AppText>
        <View className="mt-3 flex-row flex-wrap items-center gap-x-3 gap-y-2">
          <View className="flex-row items-center gap-1">
            <MapPin color={colors.muted} size={13} />
            <AppText tone="muted" className="text-xs">
              {[application.city, application.country].filter(Boolean).join(', ')}
            </AppText>
          </View>
          {application.employmentType ? (
            <AppText tone="muted" className="text-xs">
              · {application.employmentType}
            </AppText>
          ) : null}
        </View>
        <View
          className="mt-4 self-start rounded-full border px-3 py-1.5"
          style={{
            backgroundColor: colors.accentSoft,
            borderColor: colors.primary,
          }}
        >
          <AppText tone="primary" className="text-xs font-semibold">
            {application.status}
          </AppText>
        </View>
      </View>

      <View
        className="rounded-xl border p-4"
        style={{ backgroundColor: colors.surface, borderColor: colors.border }}
      >
        <AppText className="mb-4 text-sm font-semibold">Application progress</AppText>
        <View className="flex-row items-center">
          {applicationStatuses.slice(0, 6).map((status, index) => {
            const active = !isTerminal && index <= statusIndex;
            return (
              <View key={status} className="flex-1 items-center">
                <View
                  className="h-2.5 w-2.5 rounded-full"
                  style={{
                    backgroundColor: active ? colors.primary : colors.border,
                  }}
                />
                {index < 5 ? (
                  <View
                    className="absolute left-1/2 top-[5px] h-px w-full"
                    style={{
                      backgroundColor: active ? colors.primary : colors.border,
                    }}
                  />
                ) : null}
              </View>
            );
          })}
        </View>
        <View className="mt-3 flex-row justify-between">
          {['Interest', 'Prep', 'Applied', 'Assess', 'Interview', 'Offer'].map(
            (label) => (
              <AppText
                key={label}
                tone="muted"
                className="text-[8px]"
                numberOfLines={1}
              >
                {label}
              </AppText>
            ),
          )}
        </View>
        {isTerminal ? (
          <AppText tone="danger" className="mt-3 text-xs font-semibold">
            {application.status}
          </AppText>
        ) : null}
      </View>

      <View
        className="rounded-xl border px-4"
        style={{ backgroundColor: colors.surface, borderColor: colors.border }}
      >
        <DetailRow label="Salary" value={salaryLabel} />
        <DetailRow label="Applied" value={formatDate(application.applicationDate)} />
        <DetailRow label="Deadline" value={formatDate(application.deadline)} />
        <DetailRow label="Interview" value={formatDate(application.interviewDate)} />
        <DetailRow
          label="Resume reference"
          value={application.resumeReference || 'Not attached'}
        />
      </View>

      {application.deadline || application.interviewDate ? (
        <View
          className="rounded-xl border p-4"
          style={{
            backgroundColor: colors.surfaceSecondary,
            borderColor: colors.border,
          }}
        >
          <View className="mb-2 flex-row items-center gap-2">
            <CalendarDays color={colors.secondary} size={16} />
            <AppText className="text-sm font-semibold">Important dates</AppText>
          </View>
          {application.deadline ? (
            <AppText tone="secondary" className="text-xs">
              Deadline · {formatDate(application.deadline)}
            </AppText>
          ) : null}
          {application.interviewDate ? (
            <AppText tone="secondary" className="mt-1 text-xs">
              Interview · {formatDate(application.interviewDate)}
            </AppText>
          ) : null}
        </View>
      ) : null}

      {application.notes ? (
        <View
          className="rounded-xl border p-4"
          style={{ backgroundColor: colors.surface, borderColor: colors.border }}
        >
          <AppText className="mb-2 text-sm font-semibold">
            Notes & interview takeaways
          </AppText>
          <AppText tone="secondary" className="text-sm leading-6">
            {application.notes}
          </AppText>
        </View>
      ) : null}

      {application.jobUrl || application.companyUrl ? (
        <View className="gap-2">
          {application.jobUrl ? (
            <Pressable
              onPress={() => openUrl(application.jobUrl)}
              className="flex-row items-center rounded-xl border p-4"
              style={{ backgroundColor: colors.surface, borderColor: colors.border }}
            >
              <ExternalLink color={colors.primary} size={16} />
              <AppText className="ml-3 flex-1 text-sm font-medium">
                Job application
              </AppText>
              <ChevronRight color={colors.muted} size={16} />
            </Pressable>
          ) : null}
          {application.companyUrl ? (
            <Pressable
              onPress={() => openUrl(application.companyUrl)}
              className="flex-row items-center rounded-xl border p-4"
              style={{ backgroundColor: colors.surface, borderColor: colors.border }}
            >
              <ExternalLink color={colors.secondary} size={16} />
              <AppText className="ml-3 flex-1 text-sm font-medium">
                Company website
              </AppText>
              <ChevronRight color={colors.muted} size={16} />
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <ApplicationEditorModal
        visible={editorVisible}
        application={application}
        onClose={() => setEditorVisible(false)}
      />
    </ScreenContainer>
  );
}
