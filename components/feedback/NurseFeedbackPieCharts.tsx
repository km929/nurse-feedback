"use client";

import { Label, Pie, PieChart, Sector, type TooltipProps } from "recharts";
import type { PieSectorDataItem } from "recharts/types/polar/Pie";
import { ResponsiveContainer } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  type ChartConfig,
  ChartContainer,
  ChartStyle,
  ChartTooltip,
  chartColors,
} from "@/components/ui/chart";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useEffect, useMemo, useState } from "react";
import { useFeedbackStore } from "@/app/Store/useFeedbackStore";

type CountMap = Record<string, number>;

function toCountMap(values: string[], allowed: string[]): CountMap {
  const normalizedAllowed = allowed.map((v) => v.toLowerCase());
  const counts: CountMap = Object.fromEntries(allowed.map((k) => [k, 0]));
  for (const raw of values) {
    const v = (raw || "").trim();
    const idx = normalizedAllowed.indexOf(v.toLowerCase());
    if (idx >= 0) counts[allowed[idx]] += 1;
  }
  return counts;
}

function slugify(label: string) {
  return label.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

function mapToPieData(
  map: CountMap,
  categories: string[]
): Array<{ status: string; label: string; value: number; fill: string }> {
  return categories.map((cat, i) => {
    const key = slugify(cat);
    return {
      status: key,
      label: cat,
      value: map[cat] || 0,
      fill: `var(--color-${key})`,
    };
  });
}

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-card text-card-foreground py-2 px-4 rounded-md border border-border text-sm shadow-lg">
        <p className="flex items-center gap-2.5 mb-0">
          <span
            className="inline-block w-3 h-3 rounded-sm"
            style={{
              backgroundColor: payload[0].payload?.fill || payload[0].color,
            }}
          ></span>
          <span>
            {payload?.[0]?.name ? payload[0].name : ""}{" "}
            <span className="font-bold text-primary">{payload[0].value}</span>
          </span>
        </p>
      </div>
    );
  }
  return null;
};

const CustomLegend = ({ data }: { data: any[] }) => {
  return (
    <div className="grid grid-cols-1 gap-3">
      {data.map((item) => (
        <div key={item.status} className="flex items-center gap-2">
          <span
            className="inline-block w-3 h-3 rounded-sm"
            style={{ backgroundColor: item.fill }}
          ></span>
          <span className="text-sm">
            {item.label}: {item.value}
          </span>
        </div>
      ))}
    </div>
  );
};

function PieCard({
  title,
  id,
  data,
  categories,
}: {
  title: string;
  id: string;
  data: Array<{ status: string; label: string; value: number; fill: string }>;
  categories: string[];
}) {
  const chartConfig: ChartConfig = categories.reduce((acc, cat, i) => {
    const key = slugify(cat);
    acc[key] = { label: cat, color: chartColors[i % chartColors.length] };
    return acc;
  }, {} as ChartConfig);

  const [activeStatus, setActiveStatus] = useState(() => data[0]?.status || "");

  useEffect(() => {
    if (data.length > 0 && !data.find((item) => item.status === activeStatus)) {
      setActiveStatus(data[0].status);
    }
  }, [data, activeStatus]);

  const activeIndex = useMemo(
    () =>
      Math.max(
        0,
        data.findIndex((item) => item.status === activeStatus)
      ),
    [activeStatus, data]
  );

  const statuses = useMemo(() => data.map((item) => item.status), [data]);

  return (
    <Card
      data-chart={id}
      className="flex flex-col border border-border text-foreground w-full bg-card"
    >
      <ChartStyle id={id} config={chartConfig} />
      <CardHeader className="flex flex-col items-start gap-3 pb-0">
        <div className="grid gap-1 flex-1">
          <CardTitle className="text-base">{title}</CardTitle>
        </div>
        {categories.length > 1 && (
          <Select value={activeStatus} onValueChange={setActiveStatus}>
            <SelectTrigger
              className="h-8 w-[180px] bg-background rounded-lg pl-2.5 border-border"
              aria-label="Select a category"
            >
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent
              align="end"
              className="rounded-xl bg-popover text-popover-foreground border-border"
            >
              {statuses.map((key) => {
                const config = chartConfig[key as keyof typeof chartConfig];
                const dataItem = data.find((item) => item.status === key);

                if (!config || !dataItem) return null;

                return (
                  <SelectItem
                    key={key}
                    value={key}
                    className="rounded-lg [&_span]:flex"
                  >
                    <div className="flex items-center gap-2 text-xs">
                      <span
                        className="flex h-3 w-3 shrink-0 rounded-sm"
                        style={{
                          backgroundColor: dataItem.fill,
                        }}
                      />
                      {config.label}
                    </div>
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        )}
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4 pb-4">
        <div className="w-full h-[280px]">
          <ChartContainer
            id={id}
            config={chartConfig}
            className="w-full h-full"
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <ChartTooltip cursor={false} content={<CustomTooltip />} />
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="label"
                  innerRadius={60}
                  strokeWidth={5}
                  {...({ activeIndex } as any)}
                  activeShape={(props: PieSectorDataItem) => {
                    const { outerRadius = 0 } = props;
                    return (
                      <g>
                        <Sector {...props} outerRadius={outerRadius + 10} />
                        <Sector
                          {...props}
                          outerRadius={outerRadius + 25}
                          innerRadius={outerRadius + 12}
                        />
                      </g>
                    );
                  }}
                >
                  <Label
                    content={({ viewBox }) => {
                      if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                        const { cx, cy } = viewBox;
                        return (
                          <text
                            x={cx}
                            y={cy}
                            textAnchor="middle"
                            dominantBaseline="middle"
                          >
                            <tspan
                              x={cx}
                              y={cy}
                              className="text-2xl font-bold fill-foreground"
                            >
                              {data[activeIndex]?.value.toLocaleString() || 0}
                            </tspan>
                            <tspan
                              x={cx}
                              y={(cy || 0) + 20}
                              className="fill-muted-foreground text-xs"
                            >
                              {data[activeIndex]?.label || "Total"}
                            </tspan>
                          </text>
                        );
                      }
                      return null;
                    }}
                  />
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </ChartContainer>
        </div>
        <CustomLegend data={data} />
      </CardContent>
    </Card>
  );
}

export default function NurseFeedbackPieCharts() {
  const {
    technicalFeedback,
    clinicWorkEnvironment,
    growthFeedback,
    initializeFromCSV,
  } = useFeedbackStore();
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    if (
      technicalFeedback.length === 0 &&
      clinicWorkEnvironment.length === 0 &&
      growthFeedback.length === 0
    ) {
      console.log("[v0] No data in store, initializing from CSV");
      initializeFromCSV();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    setIsLoaded(true);
  }, [
    clinicWorkEnvironment.length,
    growthFeedback.length,
    initializeFromCSV,
    technicalFeedback.length,
  ]);

  const charts = useMemo(() => {
    const yesNoCategories = ["Yes", "No"];
    const yesNoSometimesCategories = ["Yes", "No", "Sometimes"];
    const trainingCategories = ["Yes", "No", "Maybe later"];

    const tabletWorking = mapToPieData(
      toCountMap(
        technicalFeedback.map((t) => t.tabletWorking),
        yesNoCategories
      ),
      yesNoCategories
    );

    const internetProblems = mapToPieData(
      toCountMap(
        technicalFeedback.map((t) => t.internetProblems),
        yesNoSometimesCategories
      ),
      yesNoSometimesCategories
    );

    const getHelpQuickly = mapToPieData(
      toCountMap(
        technicalFeedback.map((t) => t.getHelpQuickly),
        yesNoSometimesCategories
      ),
      yesNoSometimesCategories
    );

    const doctorsRespectful = mapToPieData(
      toCountMap(
        technicalFeedback.map((t) => t.doctorsRespectful),
        yesNoCategories
      ),
      yesNoCategories
    );

    const comfortableTimings = mapToPieData(
      toCountMap(
        clinicWorkEnvironment.map((c) => c.comfortableTimings),
        yesNoCategories
      ),
      yesNoCategories
    );

    const cleanValues = clinicWorkEnvironment.map((c) => c.clinicClean);
    const safeValues = clinicWorkEnvironment.map((c) => c.feelSafe);
    const combined = cleanValues
      .map((v, i) => ({
        clean: (v || "").trim(),
        safe: (safeValues[i] || "").trim(),
      }))
      .map(({ clean, safe }) =>
        clean.toLowerCase() === "yes" && safe.toLowerCase() === "yes"
          ? "Yes"
          : "No"
      );
    const clinicCleanSafe = mapToPieData(
      toCountMap(combined, yesNoCategories),
      yesNoCategories
    );

    const proudOfWork = mapToPieData(
      toCountMap(
        growthFeedback.map((g) => g.proudOfWork),
        yesNoCategories
      ),
      yesNoCategories
    );

    const careerGrowth = mapToPieData(
      toCountMap(
        growthFeedback.map((g) => g.careerGrowth),
        yesNoCategories
      ),
      yesNoCategories
    );

    const trainingRequirement = mapToPieData(
      toCountMap(
        growthFeedback.map((g) => g.requireTraining),
        trainingCategories
      ),
      trainingCategories
    );

    const medicinesAvailability = mapToPieData(
      toCountMap(
        clinicWorkEnvironment.map((c) => c.medicinesAvailable),
        yesNoCategories
      ),
      yesNoCategories
    );

    const helpfulManagers = mapToPieData(
      toCountMap(
        clinicWorkEnvironment.map((c) => c.managersHelpful),
        yesNoCategories
      ),
      yesNoCategories
    );

    const patientTrust = mapToPieData(
      toCountMap(
        clinicWorkEnvironment.map((c) => c.patientsTrustYou),
        yesNoCategories
      ),
      yesNoCategories
    );

    return {
      tabletWorking,
      internetProblems,
      getHelpQuickly,
      doctorsRespectful,
      comfortableTimings,
      clinicCleanSafe,
      proudOfWork,
      careerGrowth,
      trainingRequirement,
      medicinesAvailability,
      helpfulManagers,
      patientTrust,
    };
  }, [technicalFeedback, clinicWorkEnvironment, growthFeedback]);

  if (
    !isLoaded ||
    (technicalFeedback.length === 0 &&
      clinicWorkEnvironment.length === 0 &&
      growthFeedback.length === 0)
  ) {
    return (
      <div className="space-y-10">
        <div className="text-center py-8">
          <p className="text-muted-foreground">Loading feedback data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <section>
        <h2 className="mb-4 text-xl text-primary font-extrabold">
          Tablet & Internet Performance
        </h2>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <PieCard
            id="tablet-working"
            title="Tablet Working Well"
            data={charts.tabletWorking}
            categories={["Yes", "No"]}
          />
          <PieCard
            id="internet-problems"
            title="Internet Problems During Consultations"
            data={charts.internetProblems}
            categories={["Yes", "No", "Sometimes"]}
          />
          {/* <PieCard
            id="get-help-quickly"
            title="Get Help Quickly When Issues Arise"
            data={charts.getHelpQuickly}
            categories={["Yes", "No", "Sometimes"]}
          /> */}
          <PieCard
            id="doctors-respectful"
            title="Doctors' Behavior and Respect"
            data={charts.doctorsRespectful}
            categories={["Yes", "No"]}
          />
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-xl text-primary font-extrabold">
          Work Environment & Clinic Conditions
        </h2>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <PieCard
            id="comfortable-timings"
            title="Comfortable with Clinic Timings"
            data={charts.comfortableTimings}
            categories={["Yes", "No"]}
          />
          <PieCard
            id="clinic-clean-safe"
            title="Clinic Clean & Safe"
            data={charts.clinicCleanSafe}
            categories={["Yes", "No"]}
          />
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-xl text-primary font-extrabold">
          Career Satisfaction & Growth
        </h2>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <PieCard
            id="proud-of-work"
            title="Proud of Work"
            data={charts.proudOfWork}
            categories={["Yes", "No"]}
          />
          <PieCard
            id="career-growth"
            title="Career Growth"
            data={charts.careerGrowth}
            categories={["Yes", "No"]}
          />
          <PieCard
            id="training-requirement"
            title="Training Requirement"
            data={charts.trainingRequirement}
            categories={["Yes", "No", "Maybe later"]}
          />
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-xl text-primary font-extrabold">
          Additional Insights
        </h2>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <PieCard
            id="medicines-availability"
            title="Medicines Availability"
            data={charts.medicinesAvailability}
            categories={["Yes", "No"]}
          />
          <PieCard
            id="helpful-managers"
            title="Helpful Field Managers"
            data={charts.helpfulManagers}
            categories={["Yes", "No"]}
          />
          <PieCard
            id="patient-trust"
            title="Patient Trust and Behavior"
            data={charts.patientTrust}
            categories={["Yes", "No"]}
          />
        </div>
      </section>
    </div>
  );
}
