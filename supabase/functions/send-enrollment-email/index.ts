import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')
const FROM_EMAIL = Deno.env.get('FROM_EMAIL') ?? 'UKAG Portal <portal@ukacademiesofgymnastics.com>'
const PORTAL_URL = Deno.env.get('PORTAL_URL') ?? 'https://portal.ukacademiesofgymnastics.com'
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Course display names
const COURSE_NAMES: Record<string, string> = {
  level1_assistant_v1: 'Level 1 Assistant Coach Award in Gymnastics',
  level2_lead_v1: 'Level 2 Lead Coach Award in Gymnastics',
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

function buildEnrollmentEmail(firstName: string, courseName: string, courseUrl: string) {
  const isCoachingAward = courseName.includes('Level 1') || courseName.includes('Level 2')
  const body = `
    <h2 style="margin:0 0 8px;font-family:Montserrat,Arial,sans-serif;font-size:20px;font-weight:900;color:#0F1E3A;">
      You've been enrolled, ${firstName}! 🎉
    </h2>
    <p style="margin:0 0 16px;font-size:14px;color:#475569;line-height:1.6;">
      You have been enrolled in the following course on the UKAG Coaching &amp; Accreditation Portal:
    </p>

    <div style="background:#f0f4fa;border-left:4px solid #F5C518;border-radius:8px;padding:16px 20px;margin:0 0 24px;">
      <div style="font-family:Montserrat,Arial,sans-serif;font-weight:900;font-size:16px;color:#0F1E3A;">${courseName}</div>
      <div style="font-size:12px;color:#64748b;margin-top:4px;">UK Academies of Gymnastics</div>
    </div>

    ${isCoachingAward ? `
    <p style="margin:0 0 16px;font-size:14px;color:#475569;line-height:1.6;">
      This is a blended learning programme — you'll complete online modules through the portal alongside a practical assessment with your assigned assessor. Your coordinator will be in touch with more details.
    </p>
    ` : `
    <p style="margin:0 0 16px;font-size:14px;color:#475569;line-height:1.6;">
      You can access your course at any time from the portal. Work through the modules at your own pace and download your certificate once complete.
    </p>
    `}

    <table cellpadding="0" cellspacing="0" style="margin:24px 0;">
      <tr>
        <td style="border-radius:8px;background:#1e52a4;">
          <a href="${PORTAL_URL}${courseUrl}"
             style="display:inline-block;padding:14px 28px;font-family:Montserrat,Arial,sans-serif;font-weight:900;font-size:14px;color:#ffffff;text-decoration:none;border-radius:8px;">
            Go to My Course →
          </a>
        </td>
      </tr>
    </table>

    <p style="margin:0;font-size:13px;color:#94a3b8;line-height:1.5;">
      If you have any questions about your course, please contact us at
      <a href="mailto:info@ukacademiesofgymnastics.com" style="color:#1e52a4;">info@ukacademiesofgymnastics.com</a>
    </p>
  `
  return emailShell(body)
}

function buildReminderEmail(firstName: string, courseName: string, courseUrl: string) {
  const body = `
    <h2 style="margin:0 0 8px;font-family:Montserrat,Arial,sans-serif;font-size:20px;font-weight:900;color:#0F1E3A;">
      A quick nudge, ${firstName} 👋
    </h2>
    <p style="margin:0 0 16px;font-size:14px;color:#475569;line-height:1.6;">
      We noticed you haven't yet completed the following course on the UKAG portal.
      Your progress is saved — you can pick up exactly where you left off.
    </p>

    <div style="background:#f0f4fa;border-left:4px solid #F5C518;border-radius:8px;padding:16px 20px;margin:0 0 24px;">
      <div style="font-family:Montserrat,Arial,sans-serif;font-weight:900;font-size:16px;color:#0F1E3A;">${courseName}</div>
      <div style="font-size:12px;color:#64748b;margin-top:4px;">UK Academies of Gymnastics</div>
    </div>

    <p style="margin:0 0 20px;font-size:14px;color:#475569;line-height:1.6;">
      Completing this course keeps your UKAG accreditation up to date and helps you deliver the best possible gymnastics coaching. It shouldn't take long — why not finish it today?
    </p>

    <table cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
      <tr>
        <td style="border-radius:8px;background:#1e52a4;">
          <a href="${PORTAL_URL}${courseUrl}"
             style="display:inline-block;padding:14px 28px;font-family:Montserrat,Arial,sans-serif;font-weight:900;font-size:14px;color:#ffffff;text-decoration:none;border-radius:8px;">
            Continue My Course →
          </a>
        </td>
      </tr>
    </table>

    <p style="margin:0;font-size:13px;color:#94a3b8;line-height:1.5;">
      If you have any questions, contact us at
      <a href="mailto:info@ukacademiesofgymnastics.com" style="color:#1e52a4;">info@ukacademiesofgymnastics.com</a>
    </p>
  `
  return emailShell(body)
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const payload = await req.json()

    // Handle both direct call and DB webhook formats
    const record = payload.record ?? payload
    const { user_id, course_id } = record
    const type: 'enrollment' | 'reminder' = payload.type ?? record.type ?? 'enrollment'

    if (!user_id || !course_id) {
      return new Response(JSON.stringify({ error: 'Missing user_id or course_id' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name, email')
      .eq('id', user_id)
      .single()

    if (!profile?.email) {
      return new Response(JSON.stringify({ error: 'No email found for user' }), {
        status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const firstName = profile.full_name?.split(' ')[0] ?? 'there'
    const courseName = COURSE_NAMES[course_id] ?? course_id
    const courseUrl = COURSE_URLS[course_id] ?? '/courses'

    const html = type === 'reminder'
      ? buildReminderEmail(firstName, courseName, courseUrl)
      : buildEnrollmentEmail(firstName, courseName, courseUrl)

    const subject = type === 'reminder'
      ? `${firstName}, your ${courseName} is waiting to be completed`
      : `You've been enrolled: ${courseName}`

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: [profile.email],
        subject,
        html,
      }),
    })

    const result = await res.json()
    return new Response(JSON.stringify({ ok: res.ok, result }), {
      status: res.ok ? 200 : 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
