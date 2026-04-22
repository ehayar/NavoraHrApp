import {
  PrismaClient,
  OrganizationStatus,
  ReportFormat,
  ReportRunStatus,
} from '../../src/generated/prisma/client';
import { REPORT_TEMPLATES, SCHEDULES, WIDGETS } from './_seed.scenarios';
import { daysFromNow, logSeed } from './_seed.utils';

export async function seedReportsAndWidgets(prisma: PrismaClient) {
  console.log('🌱 Seeding Reports + Widgets + Runs + Schedules...');

  const orgs = await prisma.organization.findMany({
    where: { status: OrganizationStatus.ACTIVE },
  });

  for (const org of orgs) {
    const creator = await prisma.user.findFirst({
      where: { organizationId: org.id },
    });

    // Report templates
    const reportTemplates = [];
    for (const r of REPORT_TEMPLATES) {
      let rt = await prisma.reportTemplate.findFirst({
        where: { organizationId: org.id, name: r.name },
      });

      if (!rt) {
        rt = await prisma.reportTemplate.create({
          data: {
            organizationId: org.id,
            name: r.name,
            description: `Seeded ${r.name}`,
            definition: { seeded: true, report: r.name },
            allowedFormats: [...r.formats],
            createdById: creator?.id ?? null,
          },
        });
      } else {
        rt = await prisma.reportTemplate.update({
          where: { id: rt.id },
          data: {
            description: `Seeded ${r.name}`,
            definition: { seeded: true, report: r.name },
            allowedFormats: [...r.formats],
          },
        });
      }

      reportTemplates.push(rt);
      logSeed(`ReportTemplate ${org.name} -> ${rt.name}`);
    }

    // Widgets (cover CHART/TABLE/NUMBER_CARD)
    for (const w of WIDGETS) {
      let dw = await prisma.dashboardWidget.findFirst({
        where: { organizationId: org.id, title: w.title },
      });

      if (!dw) {
        dw = await prisma.dashboardWidget.create({
          data: {
            organizationId: org.id,
            title: w.title,
            widgetType: w.widgetType,
            config: { seeded: true, title: w.title },
            orderIndex: 0,
          },
        });
      }
      logSeed(`Widget ${org.name} -> ${dw.title} (${dw.widgetType})`);
    }

    // Schedules
    for (let i = 0; i < SCHEDULES.length; i++) {
      const s = SCHEDULES[i];
      const rt = reportTemplates[i % reportTemplates.length];

      const existing = await prisma.scheduledReport.findFirst({
        where: {
          organizationId: org.id,
          reportTemplateId: rt.id,
          frequency: s.frequency,
          timeOfDay: s.timeOfDay,
          dayOfWeek: s.dayOfWeek ?? null,
          dayOfMonth: s.dayOfMonth ?? null,
        },
      });

      if (!existing) {
        await prisma.scheduledReport.create({
          data: {
            organizationId: org.id,
            reportTemplateId: rt.id,
            frequency: s.frequency,
            timeOfDay: s.timeOfDay,
            dayOfWeek: s.dayOfWeek ?? null,
            dayOfMonth: s.dayOfMonth ?? null,
            isEnabled: true,
          },
        });
      }

      logSeed(`ScheduledReport ${org.name} -> ${rt.name} (${s.frequency})`);
    }

    // Generated runs (cover QUEUED/RUNNING/SUCCESS/FAILED)
    const statuses: ReportRunStatus[] = [
      ReportRunStatus.QUEUED,
      ReportRunStatus.RUNNING,
      ReportRunStatus.SUCCESS,
      ReportRunStatus.FAILED,
    ];

    for (const rt of reportTemplates) {
      for (const st of statuses) {
        const format: ReportFormat = rt.allowedFormats[0] ?? ReportFormat.PDF;
        const fileName = `seed-${org.name}-${rt.name}-${st}.${String(format).toLowerCase()}`;

        const existing = await prisma.generatedReport.findFirst({
          where: {
            organizationId: org.id,
            reportTemplateId: rt.id,
            status: st,
            format,
            fileName,
          },
        });
        if (existing) continue;

        await prisma.generatedReport.create({
          data: {
            organizationId: org.id,
            reportTemplateId: rt.id,
            status: st,
            format,
            fileName: st === ReportRunStatus.SUCCESS ? fileName : null,
            fileUrl:
              st === ReportRunStatus.SUCCESS
                ? `https://example.com/reports/${fileName}`
                : null,
            error: st === ReportRunStatus.FAILED ? 'Seeded failure' : null,
            createdById: creator?.id ?? null,
            startedAt:
              st === ReportRunStatus.RUNNING ||
              st === ReportRunStatus.SUCCESS ||
              st === ReportRunStatus.FAILED
                ? daysFromNow(-1)
                : null,
            finishedAt:
              st === ReportRunStatus.SUCCESS || st === ReportRunStatus.FAILED
                ? daysFromNow(-1)
                : null,
          },
        });

        logSeed(`GeneratedReport ${org.name} -> ${rt.name} (${st})`);
      }
    }
  }

  console.log('✅ Reports & Widgets Seeded');
}
