import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { BarChart3, Flame, Hourglass, Target } from 'lucide-react-native';
import { Bars3D } from '@/components/insights/Bars3D';
import { Donut3D } from '@/components/insights/Donut3D';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { SectionHeader } from '@/components/common/SectionHeader';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';
import { type InsightMetric, useInsights } from '@/features/insights/useInsights';
import { useThemeColors } from '@/theme/useThemeColors';

const metricOptions: { value: InsightMetric; label: string }[] = [
  { value: 'tasks', label: 'Tasks' },
  { value: 'focus', label: 'Focus' },
  { value: 'habits', label: 'Habits' },
];

const metricUnit: Record<InsightMetric, { singular: string; plural: string }> = {
  tasks: { singular: 'task completed', plural: 'tasks completed' },
  focus: { singular: 'minute focused', plural: 'minutes focused' },
  habits: { singular: 'habit check-in', plural: 'habit check-ins' },
};

function formatDay(key: string) {
  return new Date(`${key}T12:00:00`).toLocaleDateString(undefined, {
    weekday: 'long',
  });
}

function InsightsSkeleton() {
  return (
    <SkeletonGroup label="Loading insights" style={{ gap: 16 }}>
      <Skeleton height={44} radius={14} />
      <Skeleton height={280} radius={18} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Skeleton height={92} radius={18} style={{ flex: 1 }} width="auto" />
        <Skeleton height={92} radius={18} style={{ flex: 1 }} width="auto" />
        <Skeleton height={92} radius={18} style={{ flex: 1 }} width="auto" />
      </View>
      <Skeleton height={230} radius={18} />
    </SkeletonGroup>
  );
}

export default function InsightsScreen() {
  const { colors } = useThemeColors();
  const insights = useInsights();
  const [metric, setMetric] = useState<InsightMetric>('tasks');
  const [selected, setSelected] = useState(6);

  const series = insights.byMetric[metric];
  const total = series.current.reduce((sum, day) => sum + day.value, 0);
  const delta = total - series.previousTotal;
  const metricColor =
    metric === 'tasks' ? colors.primary : metric === 'focus' ? colors.accent2 : colors.success;
  const point = series.current[selected] ?? series.current[series.current.length - 1];
  const unit = metricUnit[metric];

  const deltaText = useMemo(() => {
    if (series.previousTotal === 0 && total === 0) return 'No activity yet this week';
    if (series.previousTotal === 0) return 'First activity recorded';
    if (delta === 0) return 'Same as the previous 7 days';
    return `${delta > 0 ? '+' : '−'}${Math.abs(Math.round(delta))} vs previous 7 days`;
  }, [delta, series.previousTotal, total]);

  const donutTotal =
    insights.priority.high + insights.priority.medium + insights.priority.low;
  const focusTotal = insights.byMetric.focus.current.reduce((sum, day) => sum + day.value, 0);

  return (
    <ScreenContainer edges={['top', 'right', 'bottom', 'left']}>
      <ScreenHeader title="Insights" subtitle="Your last 7 days" showBack />

      {insights.isLoading && !insights.hasAnyData ? (
        <InsightsSkeleton />
      ) : (
        <>
          <SegmentedControl
            options={metricOptions}
            value={metric}
            onChange={(nextMetric) => {
              setMetric(nextMetric);
              setSelected(6);
            }}
            accessibilityLabel="Choose what to chart"
          />

          <AppCard variant="elevated" padding="lg">
            <View className="flex-row items-end justify-between gap-3">
              <View className="min-w-0 flex-1">
                <AppText tone="muted" className="text-sm">
                  {total === 1 ? unit.singular : unit.plural}
                </AppText>
                <AppText className="mt-1 text-[34px] font-bold leading-10 tracking-tight">
                  {Math.round(total)}
                </AppText>
                <AppText tone="secondary" className="mt-1 text-sm">
                  {deltaText}
                </AppText>
              </View>
              <View
                className="items-end rounded-lg px-3 py-2"
                style={{ backgroundColor: colors.surfaceSecondary }}
              >
                <AppText tone="muted" className="text-xs">
                  {formatDay(point.key)}
                </AppText>
                <AppText className="text-base font-semibold">
                  {Math.round(point.value)}
                  {metric === 'focus' ? ' min' : ''}
                </AppText>
              </View>
            </View>

            <View className="mt-4">
              <Bars3D
                data={series.current}
                color={metricColor}
                selectedIndex={selected}
                onSelect={setSelected}
                animationKey={`${metric}-${total}`}
                accessibilityLabel={`${metric} over the last 7 days: ${series.current
                  .map((day) => `${formatDay(day.key)} ${Math.round(day.value)}`)
                  .join(', ')}`}
              />
            </View>
            <AppText tone="muted" className="mt-2 text-center text-xs">
              Tap a bar to see that day
            </AppText>
          </AppCard>

          <View className="flex-row gap-3">
            {[
              { icon: Target, tint: colors.primary, value: `${insights.completionRate}%`, label: 'Task completion' },
              { icon: Flame, tint: colors.warning, value: `${insights.bestStreak}`, label: 'Best streak (days)' },
              { icon: Hourglass, tint: colors.accent2, value: `${Math.round(focusTotal)}`, label: 'Focus min / week' },
            ].map(({ icon: Icon, tint, value, label }) => (
              <AppCard key={label} padding="md" className="min-w-0 flex-1" accessible accessibilityLabel={`${label}: ${value}`}>
                <View
                  className="mb-3 h-8 w-8 items-center justify-center rounded-lg"
                  style={{ backgroundColor: colors.surfaceSecondary }}
                >
                  <Icon size={16} color={tint} />
                </View>
                <AppText className="text-xl font-bold tracking-tight">{value}</AppText>
                <AppText tone="muted" numberOfLines={2} className="mt-0.5 text-xs">
                  {label}
                </AppText>
              </AppCard>
            ))}
          </View>

          <View>
            <SectionHeader title="Task priority mix" subtitle="All of your tasks" />
            <AppCard padding="lg">
              {donutTotal === 0 ? (
                <EmptyState
                  icon={BarChart3}
                  title="No tasks to chart"
                  description="Add tasks with a priority and the mix will appear here."
                />
              ) : (
                <>
                  <Donut3D
                    animationKey={`${insights.priority.high}-${insights.priority.medium}-${insights.priority.low}`}
                    trackColor={colors.hover}
                    centerLabel={`${insights.completionRate}%`}
                    centerCaption="complete"
                    accessibilityLabel={`${insights.priority.high} high, ${insights.priority.medium} medium and ${insights.priority.low} low priority tasks`}
                    segments={[
                      { label: 'High', value: insights.priority.high, color: colors.danger },
                      { label: 'Medium', value: insights.priority.medium, color: colors.warning },
                      { label: 'Low', value: insights.priority.low, color: colors.success },
                    ]}
                  />
                  <View className="mt-3 flex-row justify-center gap-5">
                    {[
                      { label: 'High', value: insights.priority.high, color: colors.danger },
                      { label: 'Medium', value: insights.priority.medium, color: colors.warning },
                      { label: 'Low', value: insights.priority.low, color: colors.success },
                    ].map((item) => (
                      <View key={item.label} className="flex-row items-center gap-2">
                        <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                        <AppText tone="secondary" className="text-sm">
                          {item.label} {item.value}
                        </AppText>
                      </View>
                    ))}
                  </View>
                </>
              )}
            </AppCard>
          </View>

          <View>
            <SectionHeader title="Habit consistency" subtitle="Check-ins over the last 7 days" />
            <AppCard padding="none" className="overflow-hidden">
              {insights.habitWeeks.length === 0 ? (
                <EmptyState
                  icon={Flame}
                  title="No habits yet"
                  description="Create a habit and its weekly consistency shows up here."
                />
              ) : (
                insights.habitWeeks.map((habit, index) => (
                  <View
                    key={habit.id}
                    className="px-4 py-3"
                    style={{
                      borderBottomWidth: index < insights.habitWeeks.length - 1 ? 1 : 0,
                      borderBottomColor: colors.border,
                    }}
                  >
                    <View className="mb-2 flex-row items-center justify-between gap-3">
                      <AppText numberOfLines={1} className="min-w-0 flex-1 text-sm font-semibold">
                        {habit.name}
                      </AppText>
                      <AppText tone="muted" className="text-xs">
                        {habit.doneCount}/{habit.scheduledCount} scheduled
                      </AppText>
                    </View>
                    <View
                      className="flex-row gap-1.5"
                      accessible
                      accessibilityLabel={`${habit.name}: ${habit.doneCount} of ${habit.scheduledCount} scheduled days done`}
                    >
                      {habit.days.map((day) => (
                        <View
                          key={day.key}
                          className="h-6 flex-1 rounded-md"
                          style={{
                            backgroundColor: day.done
                              ? habit.color
                              : day.scheduled
                                ? colors.hover
                                : 'transparent',
                            borderWidth: day.scheduled || day.done ? 0 : 1,
                            borderColor: colors.border,
                            borderStyle: 'dashed',
                          }}
                        />
                      ))}
                    </View>
                  </View>
                ))
              )}
            </AppCard>
          </View>
        </>
      )}
    </ScreenContainer>
  );
}
