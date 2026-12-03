import { useRef, useState, useEffect } from 'react'
import html2canvas from 'html2canvas'
import { Download, MessageSquare, Star } from 'lucide-react'
import { supabase } from '../../lib/supabase'

interface Props {
  participantName: string
  courseTitle: string
  completedAt: string
  certificateId: string
  issuedBy?: string
  courseId?: string
  userId?: string
}

export function CertificateDownload({ participantName, courseTitle, completedAt, certificateId: _certificateId, issuedBy, courseId, userId }: Props) {
  const certRef = useRef<HTMLDivElement>(null)
  const [downloading, setDownloading] = useState(false)

  const [feedbackDone, setFeedbackDone] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [rating, setRating] = useState(0)
  const [hovered, setHovered] = useState(0)
  const [enjoyed, setEnjoyed] = useState('')
  const [suggestions, setSuggestions] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!courseId || !userId) return
    supabase
      .from('course_feedback')
      .select('id')
      .eq('user_id', userId)
      .eq('course_id', courseId)
      .maybeSingle()
      .then(({ data }) => { if (data) setFeedbackDone(true) })
  }, [courseId, userId])

  const dateStr = new Date(completedAt).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric',
  })
  const signerName = issuedBy ?? 'Shelley Harrison'

  async function download() {
    if (!certRef.current) return
    setDownloading(true)
    try {
      const canvas = await html2canvas(certRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      })
      canvas.toBlob(blob => {
        if (!blob) { setDownloading(false); return }
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `UKAG_Certificate_${participantName.replace(/\s+/g, '_')}.png`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
        setDownloading(false)
      })
    } catch {
      setDownloading(false)
    }
  }

  async function submitFeedback() {
    if (!courseId || !userId || rating === 0) return
    setSubmitting(true)
    try {
      await supabase.from('course_feedback').upsert({
        user_id: userId,
        course_id: courseId,
        rating,
        enjoyed: enjoyed.trim() || null,
        suggestions: suggestions.trim() || null,
      }, { onConflict: 'user_id,course_id' })
      setFeedbackDone(true)
      setShowForm(false)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <div className="flex flex-col gap-3">
        <button
          onClick={download}
          disabled={downloading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-60 transition-colors flex-shrink-0"
          style={{ fontFamily: 'Montserrat, sans-serif' }}
        >
          <Download size={12} />
          {downloading ? 'Generating…' : 'Download Certificate'}
        </button>

        {courseId && userId && (
          feedbackDone ? (
            <p className="text-xs text-green-700 font-semibold flex items-center gap-1">
              <Star size={12} className="fill-amber-400 text-amber-400" />
              Thank you for your feedback!
            </p>
          ) : showForm ? (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mt-1">
              <p className="text-xs font-black text-gray-800 mb-3" style={{ fontFamily: 'Montserrat, sans-serif' }}>
                How was this course?
              </p>
              <div className="flex gap-1 mb-3">
                {[1, 2, 3, 4, 5].map(n => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    onMouseEnter={() => setHovered(n)}
                    onMouseLeave={() => setHovered(0)}
                    className="text-2xl leading-none transition-transform hover:scale-110"
                  >
                    {n <= (hovered || rating) ? '★' : '☆'}
                  </button>
                ))}
              </div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">What did you enjoy most?</label>
              <textarea
                value={enjoyed}
                onChange={e => setEnjoyed(e.target.value)}
                rows={3}
                className="w-full text-xs border border-blue-200 rounded-lg px-3 py-2 mb-3 resize-none focus:outline-none focus:border-blue-400 bg-white"
                placeholder="What worked well for you…"
              />
              <label className="block text-xs font-semibold text-gray-700 mb-1">Any suggestions for improvement?</label>
              <textarea
                value={suggestions}
                onChange={e => setSuggestions(e.target.value)}
                rows={3}
                className="w-full text-xs border border-blue-200 rounded-lg px-3 py-2 mb-3 resize-none focus:outline-none focus:border-blue-400 bg-white"
                placeholder="Anything you'd change or add…"
              />
              <div className="flex items-center gap-2">
                <button
                  onClick={submitFeedback}
                  disabled={rating === 0 || submitting}
                  className="px-4 py-1.5 rounded-lg text-xs font-bold text-white disabled:opacity-40 transition-colors"
                  style={{ backgroundColor: '#1e52a4', fontFamily: 'Montserrat, sans-serif' }}
                >
                  {submitting ? 'Sending…' : 'Submit Feedback'}
                </button>
                <button onClick={() => setShowForm(false)} className="text-xs text-gray-500 hover:text-gray-700">
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setShowForm(true)}
              className="inline-flex items-center gap-1.5 text-xs text-[#1e52a4] font-semibold hover:underline"
            >
              <MessageSquare size={12} />
              Leave course feedback
            </button>
          )
        )}
      </div>

      {/* Off-screen certificate for html2canvas capture */}
      <div style={{ position: 'fixed', left: '-9999px', top: 0, zIndex: -1, pointerEvents: 'none' }}>
        <div
          ref={certRef}
          style={{
            width: '1400px',
            height: '990px',
            backgroundColor: '#ffffff',
            fontFamily: 'Georgia, "Times New Roman", serif',
            position: 'relative',
            overflow: 'hidden',
            boxSizing: 'border-box',
          }}
        >
          {/* Navy header band */}
          <div style={{
            position: 'absolute', top: 0, left: 0, right: 0,
            height: '220px',
            backgroundColor: '#0F1E3A',
          }} />

          {/* Gold accent stripe below header */}
          <div style={{
            position: 'absolute', top: '220px', left: 0, right: 0,
            height: '6px',
            background: 'linear-gradient(90deg, #D4AF37 0%, #F5C518 50%, #D4AF37 100%)',
          }} />

          {/* Subtle diagonal stripe pattern on header */}
          <svg style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '220px', width: '1400px', opacity: 0.07 }} xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="diag" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
                <line x1="0" y1="40" x2="40" y2="0" stroke="#F5C518" strokeWidth="1.5"/>
              </pattern>
            </defs>
            <rect width="1400" height="220" fill="url(#diag)" />
          </svg>

          {/* Gold decorative corner diamonds top-left */}
          <svg style={{ position: 'absolute', top: '12px', left: '12px', width: '90px', height: '90px', opacity: 0.6 }} viewBox="0 0 90 90">
            <polygon points="45,5 85,45 45,85 5,45" fill="none" stroke="#D4AF37" strokeWidth="1.5"/>
            <polygon points="45,15 75,45 45,75 15,45" fill="none" stroke="#F5C518" strokeWidth="1"/>
          </svg>

          {/* Gold decorative corner diamonds top-right */}
          <svg style={{ position: 'absolute', top: '12px', right: '12px', width: '90px', height: '90px', opacity: 0.6 }} viewBox="0 0 90 90">
            <polygon points="45,5 85,45 45,85 5,45" fill="none" stroke="#D4AF37" strokeWidth="1.5"/>
            <polygon points="45,15 75,45 45,75 15,45" fill="none" stroke="#F5C518" strokeWidth="1"/>
          </svg>

          {/* UKAG logo in header */}
          <div style={{
            position: 'absolute', top: '32px', left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '6px',
          }}>
            {/* Logo mark */}
            <div style={{
              display: 'flex',
              gap: '2px',
              alignItems: 'center',
            }}>
              <div style={{ fontFamily: 'Montserrat, Arial, sans-serif', fontWeight: 900, fontSize: '36px', color: '#ef462c', lineHeight: 1 }}>UK</div>
              <div style={{ fontFamily: 'Montserrat, Arial, sans-serif', fontWeight: 900, fontSize: '36px', color: '#F5C518', lineHeight: 1 }}>AG</div>
            </div>
            {/* Org name */}
            <div style={{
              fontFamily: 'Montserrat, Arial, sans-serif',
              fontWeight: 700,
              fontSize: '15px',
              color: '#c0cfe8',
              letterSpacing: '3px',
              textTransform: 'uppercase' as const,
              lineHeight: 1,
            }}>
              UK Academies of Gymnastics
            </div>
            {/* Gold rule */}
            <div style={{ width: '300px', height: '1px', backgroundColor: '#D4AF37', marginTop: '6px' }} />
            {/* Subtitle */}
            <div style={{
              fontFamily: 'Montserrat, Arial, sans-serif',
              fontWeight: 500,
              fontSize: '12px',
              color: '#8899bb',
              letterSpacing: '2px',
              textTransform: 'uppercase' as const,
            }}>
              Certificate of Achievement
            </div>
          </div>

          {/* Gold border frame on body area */}
          <div style={{
            position: 'absolute', top: '246px', left: '30px', right: '30px', bottom: '30px',
            border: '2px solid #D4AF37',
            boxSizing: 'border-box',
          }} />
          <div style={{
            position: 'absolute', top: '254px', left: '38px', right: '38px', bottom: '38px',
            border: '0.5px solid #D4AF37',
            boxSizing: 'border-box',
            opacity: 0.5,
          }} />

          {/* Faint watermark */}
          <div style={{
            position: 'absolute', top: '55%', left: '50%',
            transform: 'translate(-50%, -50%) rotate(-25deg)',
            fontSize: '130px',
            fontWeight: 900,
            fontFamily: 'Montserrat, Arial, sans-serif',
            color: 'rgba(15,30,58,0.03)',
            letterSpacing: '-4px',
            whiteSpace: 'nowrap',
            userSelect: 'none',
            pointerEvents: 'none',
          }}>
            UK ACADEMIES
          </div>

          {/* Body content */}
          <div style={{
            position: 'absolute', top: '246px', left: '0', right: '0', bottom: '0',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px 120px 50px',
            gap: '0',
          }}>
            {/* Certify preamble */}
            <div style={{
              fontFamily: 'Georgia, serif',
              fontSize: '17px',
              color: '#7a6a4a',
              fontStyle: 'italic',
              marginBottom: '18px',
              letterSpacing: '0.5px',
            }}>
              This is to certify that
            </div>

            {/* Candidate name */}
            <div style={{
              fontFamily: 'Montserrat, Arial, sans-serif',
              fontWeight: 900,
              fontSize: '58px',
              color: '#0F1E3A',
              textAlign: 'center',
              lineHeight: 1.05,
              marginBottom: '10px',
              letterSpacing: '-0.5px',
            }}>
              {participantName}
            </div>

            {/* Gold divider under name */}
            <div style={{
              width: '500px', height: '2px',
              background: 'linear-gradient(90deg, transparent, #D4AF37 20%, #F5C518 50%, #D4AF37 80%, transparent)',
              marginBottom: '20px',
            }} />

            {/* Has completed text */}
            <div style={{
              fontFamily: 'Montserrat, Arial, sans-serif',
              fontWeight: 500,
              fontSize: '15px',
              color: '#555',
              textAlign: 'center',
              marginBottom: '14px',
              letterSpacing: '0.3px',
            }}>
              has successfully completed
            </div>

            {/* Course title */}
            <div style={{
              fontFamily: 'Montserrat, Arial, sans-serif',
              fontWeight: 900,
              fontSize: courseTitle.length > 50 ? '28px' : courseTitle.length > 35 ? '34px' : '40px',
              color: '#0F1E3A',
              textAlign: 'center',
              lineHeight: 1.2,
              marginBottom: '28px',
              maxWidth: '900px',
            }}>
              {courseTitle}
            </div>

            {/* Signature row */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              width: '100%',
              maxWidth: '900px',
              marginTop: '8px',
            }}>
              {/* Date block */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', minWidth: '160px' }}>
                <div style={{
                  fontFamily: 'Montserrat, Arial, sans-serif',
                  fontWeight: 900,
                  fontSize: '11px',
                  color: '#999',
                  letterSpacing: '1.5px',
                  textTransform: 'uppercase' as const,
                }}>
                  Date Awarded
                </div>
                <div style={{ width: '140px', height: '1px', backgroundColor: '#ccc' }} />
                <div style={{
                  fontFamily: 'Montserrat, Arial, sans-serif',
                  fontWeight: 700,
                  fontSize: '14px',
                  color: '#333',
                }}>
                  {dateStr}
                </div>
              </div>

              {/* Signature centre */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                <div style={{
                  fontFamily: '"Dancing Script", "Brush Script MT", cursive',
                  fontSize: '40px',
                  color: '#1a1a1a',
                  letterSpacing: '1px',
                  lineHeight: 1,
                }}>
                  S.Harrison
                </div>
                <div style={{ width: '260px', height: '1px', backgroundColor: '#333' }} />
                <div style={{
                  fontFamily: 'Montserrat, Arial, sans-serif',
                  fontWeight: 700,
                  fontSize: '13px',
                  color: '#333',
                }}>
                  {signerName}
                </div>
                <div style={{
                  fontFamily: 'Montserrat, Arial, sans-serif',
                  fontSize: '11px',
                  color: '#777',
                  letterSpacing: '0.5px',
                }}>
                  UKAG Training Coordinator
                </div>
              </div>

              {/* CPD stamp */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', minWidth: '160px' }}>
                <div style={{
                  width: '72px',
                  height: '72px',
                  borderRadius: '50%',
                  border: '2.5px solid #0F1E3A',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: '#f8f9fa',
                }}>
                  <div style={{ fontFamily: 'Montserrat, Arial, sans-serif', fontWeight: 900, fontSize: '12px', color: '#0F1E3A', lineHeight: 1.2, textAlign: 'center' }}>UKAG<br />CPD</div>
                  <div style={{ fontFamily: 'Montserrat, Arial, sans-serif', fontSize: '7.5px', color: '#555', letterSpacing: '0.5px', marginTop: '2px' }}>Accredited</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
