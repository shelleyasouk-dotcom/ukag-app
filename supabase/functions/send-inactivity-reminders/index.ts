import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')
const FROM_EMAIL = Deno.env.get('FROM_EMAIL') ?? 'UKAG Portal <portal@ukacademiesofgymnastics.com>'
const PORTAL_URL = Deno.env.get('PORTAL_URL') ?? 'https://portal.ukacademiesofgymnastics.com'
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

// Days of inactivity before a reminder is sent
const INACTIVITY_DAYS = 7

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const COURSE_NAMES: Record<string, string> = {
  level1_assistant_v1: 'Level 1 Assistant Coach Award',
  level2_lead_v1: 'Level 2 Lead Coach Award',
  safeguarding_v1: 'Safeguarding in Gymnastics',
  first_aid_basic_v1: 'First Aid Awareness',
  first_aid_advanced_v1: 'Paediatric First Aid',
  anaphylaxis_v1: 'Anaphylaxis Awareness',
  send_awareness_v1: 'SEND Awareness',
  equality_inclusion_v1: 'Equality & Inclusion',
  behaviour_v1: 'Behaviour Management',
  leadership_v1: 'Leadership in Gymnastics',
  junior_coach_v1: 'Junior Coach Programme',
  area_lead_v1: 'Area Lead Programme',
  tutor_assessor_v1: 'Tutor / Assessor Award',
  trampoline_teacher_v1: 'Trampoline Teacher Award',
  maintenance_v1: 'Facilities Maintenance Training',
}

const COURSE_URLS: Record<string, string> = {
  level1_assistant_v1: '/courses/level-1-assistant',
  level2_lead_v1: '/courses/level-2-lead',
  safeguarding_v1: '/courses/safeguarding',
  first_aid_basic_v1: '/courses/first-aid-basic',
  first_aid_advanced_v1: '/courses/first-aid-advanced',
  anaphylaxis_v1: '/courses/anaphylaxis',
  send_awareness_v1: '/courses/send-awareness',
  equality_inclusion_v1: '/courses/equality-inclusion',
  behaviour_v1: '/courses/behaviour',
  leadership_v1: '/courses/leadership',
  junior_coach_v1: '/courses/junior-coach',
  area_lead_v1: '/courses/area-lead',
  tutor_assessor_v1: '/courses/tutor-assessor',
  trampoline_teacher_v1: '/courses/trampoline-teacher',
  maintenance_v1: '/courses/maintenance',
}

function emailShell(body: string) {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:32px 16px;">
    <tr><td align="center">
      <table width="100%" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">
        <tr><td style="background:#0F1E3A;padding:24px 32px;text-align:center;">
          <div style="font-family:Montserrat,Arial,sans-serif;font-weight:900;font-size:22px;letter-spacing:-0.5px;">
            <span style="color:#ef462c;">UK</span><span style="color:#f4cc2c;">AG</span>
          </div>
          <div style="color:#94a3b8;font-size:11px;margin-top:4px;letter-spacing:1px;text-transform:uppercase;">Coaching &amp; Accreditation Portal</div>
        </td></tr>
        <tr><td style="padding:32px;">${body}</td></tr>
        <tr><td style="background:#f8fafc;padding:20px 32px;border-top:1px solid #e2e8f0;text-align:center;">
          <p style="margin:0;font-size:11px;color:#94a3b8;">
            UK Academies of Gymnastics &nbsp;·&nbsp;
            <a href="${PORTAL_URL}" style="color:#1e52a4;text-decoration:none;">ukacademiesofgymnastics.com</a>
          </p>
          <p style="margin:6px 0 0;font-size:11px;color:#cbd5e1;">
            Questions? Email <a href="mailto:info@ukacademiesofgymnastics.com" style="color:#1e52a4;">info@ukacademiesofgymnastics.com</a>
          </p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`
}

function buildReminderEmail(firstName: string, courses: { name: string; url: string; daysSince: number | null; enrolled_at: string }[]) {
  const courseRows = courses.map(c => {
    const status = c.daysSince === null
      ? `<span style="color:#f59e0b;font-size:12px;">Not yet started</span>`
      : `<span style="color:#64748b;font-size:12px;">Last activity ${c.daysSince} day${c.daysSince !== 1 ? 's' : ''} ago</span>`
    return `
      <tr>
        <td style="padding:12px 0;border-bottom:1px solid #f1f5f9;">
          <a href="${PORTAL_URL}${c.url}" style="font-family:Montserrat,Arial,sans-serif;font-weight:700;font-size:14px;color:#1e52a4;text-decoration:none;">${c.name}</a>
          <div style="margin-top:3px;">${status}</div>
        </td>
        <td style="padding:12px 0 12px 16px;border-bottom:1px solid #f1f5f9;vertical-align:middle;" align="right">
          <a href="${PORTAL_URL}${c.url}"
             style="display:inline-block;padding:6px 14px;background:#1e52a4;border-radius:6px;font-family:Montserrat,Arial,sans-serif;font-weight:700;font-size:12px;color:#ffffff;text-decoration:none;">
            Continue →
          </a>
        </td>
      </tr>`
  }).join('')

  const body = `
    <h2 style="margin:0 0 8px;font-family:Montserrat,Arial,sans-serif;font-size:20px;font-weight:900;color:#0F1E3A;">
      Don't forget your courses, ${firstName}!
    </h2>
    <p style="margin:0 0 20px;font-size:14px;color:#475569;line-height:1.6;">
      You have ${courses.length === 1 ? 'a course' : 'courses'} on the UKAG portal waiting for you.
      Pick up where you left off — your progress is saved automatically.
    </p>

    <table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
      ${courseRows}
    </table>

    <table cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
      <tr>
        <td style="border-radius:8px;background:#0F1E3A;">
          <a href="${PORTAL_URL}/courses"
             style="display:inline-block;padding:14px 28px;font-family:Montserrat,Arial,sans-serif;font-weight:900;font-size:14px;color:#ffffff;text-decoration:none;border-radius:8px;">
            Go to My Courses →
          </a>
        </td>
      </tr>
    </table>

    <p style="margin:0;font-size:12px;color:#94a3b8;line-height:1.5;">
      You're receiving this because you have active course enrolments on the UKAG portal.
      If you have questions, contact us at <a href="mailto:info@ukacademiesofgymnastics.com" style="color:#1e52a4;">info@ukacademiesofgymnastics.com</a>
    </p>
  `
  return emailShell(body)
}

async function sendEmail(to: string, subject: string, html: string) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from: FROM_EMAIL, to: [to], subject, html }),
  })
  return res.ok
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - INACTIVITY_DAYS)
    const cutoff = cutoffDate.toISOString()

    // Get all enrollments that haven't earned a certificate yet
    const { data: enrollments } = await supabase
      .from('course_enrollments')
      .select('user_id, course_id, enrolled_at')

    if (!enrollments?.length) {
      return new Response(JSON.stringify({ sent: 0, message: 'No enrollments found' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Get certificates to exclude completed courses
    const { data: certificates } = await supabase
      .from('course_certificates')
      .select('user_id, course_id')

    const certSet = new Set(
      (certificates ?? []).map(c => `${c.user_id}:${c.course_id}`)
    )

    // Get latest progress per user+course
    const { data: progress } = await supabase
      .from('course_progress')
      .select('user_id, course_id, completed_at')
      .order('completed_at', { ascending: false })

    // Build map: "userId:courseId" → latest activity date
    const lastActivity = new Map<string, string>()
    for (const p of progress ?? []) {
      const key = `${p.user_id}:${p.course_id}`
      if (!lastActivity.has(key)) {
        lastActivity.set(key, p.completed_at)
      }
    }

    // Filter enrollments: not complete AND (no activity OR activity before cutoff)
    const inactive = enrollments.filter(e => {
      const key = `${e.user_id}:${e.course_id}`
      if (certSet.has(key)) return false // already complete
      const last = lastActivity.get(key)
      if (!last) {
        // Never started — check if enrolled more than INACTIVITY_DAYS ago
        return new Date(e.enrolled_at) < cutoffDate
      }
      return last < cutoff
    })

    if (!inactive.length) {
      return new Response(JSON.stringify({ sent: 0, message: 'No inactive candidates to remind' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Group by user
    const byUser = new Map<string, typeof inactive>()
    for (const e of inactive) {
      const list = byUser.get(e.user_id) ?? []
      list.push(e)
      byUser.set(e.user_id, list)
    }

    // Fetch profiles for all affected users
    const userIds = [...byUser.keys()]
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, full_name, email')
      .in('id', userIds)

    const profileMap = new Map((profiles ?? []).map(p => [p.id, p]))

    let sent = 0
    const now = Date.now()

    for (const [userId, userEnrollments] of byUser) {
      const profile = profileMap.get(userId)
      if (!profile?.email) continue

      const courses = userEnrollments.map(e => {
        const last = lastActivity.get(`${e.user_id}:${e.course_id}`)
        const daysSince = last
          ? Math.floor((now - new Date(last).getTime()) / 86400000)
          : null
        return {
          name: COURSE_NAMES[e.course_id] ?? e.course_id,
          url: COURSE_URLS[e.course_id] ?? '/courses',
          daysSince,
          enrolled_at: e.enrolled_at,
        }
      })

      const firstName = profile.full_name?.split(' ')[0] ?? 'there'
      const html = buildReminderEmail(firstName, courses)
      const subject = courses.length === 1
        ? `${firstName}, your ${courses[0].name} is waiting for you`
        : `${firstName}, you have ${courses.length} courses waiting for you`

      const ok = await sendEmail(profile.email, subject, html)
      if (ok) sent++
    }

    return new Response(JSON.stringify({ sent, checked: byUser.size }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
