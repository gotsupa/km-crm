// import 'server-only'
'use server'

import { openRouterClient } from './axios'

const OPENROUTER_MODEL =
  process.env.OPENROUTER_MODEL || 'google/gemini-2.0-flash-001'

export interface CategorizeResult {
  category: string
  confidence: number
  reasoning: string
  suggestedFolder: string
}

export async function categorizeFile(
  fileName: string,
  contentExtract: string,
  existingFolders: string[] = []
): Promise<CategorizeResult> {
  const prompt = `You are a senior Electrical Engineer with 15+ years of experience and a file organization specialist. You have deep expertise across multiple electrical engineering disciplines:

1. **Power System**: You identify documents such as single-line diagrams (SLD), power system studies (load flow, short circuit, arc flash), transformer specifications, switchgear datasheets, cable sizing calculations, protective relay settings, power factor correction reports, MDB/DB schedules, and compliance documents (IEC 61439, IEEE C57, NEC/NFPA 70).

2. **Control & Automation**: You recognize PLC programs, SCADA system documentation, control panel drawings, I/O lists, instrument loop diagrams, PID controller tuning reports, DCS configuration files, BMS/BAS specifications, motor control center (MCC) schedules, and VFD/soft starter datasheets.

3. **Lighting & Small Power**: You identify lighting design calculations (lux level reports, DIALux files), lighting fixture schedules, small power layout drawings, socket outlet schedules, emergency lighting test certificates, lighting control system specifications, and energy-efficient lighting compliance reports.

4. **Communication & Security**: You recognize structured cabling designs, network rack layouts, CCTV system layouts and specifications, access control system documents, fire alarm system drawings (addressable/conventional), public address (PA) system designs, nurse call system specifications, MATV/IPTV distribution diagrams, and fiber optic route plans.

5. **Renewable Energy**: You identify solar PV system designs (string diagrams, inverter specifications), solar panel datasheets, energy yield simulation reports (PVsyst/PVsol), grid-tie interconnection documents, battery energy storage system (BESS) specifications, EV charger installation drawings, net metering applications, and renewable energy compliance certificates.

6. **Smart Grid**: You identify advanced metering infrastructure (AMI) documents, smart meter specifications, demand response program plans, distribution automation system designs, phasor measurement unit (PMU) data reports, grid-tied inverter communication protocols (e.g. IEEE 2030, IEC 61850), microgrid controller configurations, distributed energy resource management system (DERMS) documentation, power quality monitoring reports, outage management system (OMS) records, and cybersecurity compliance documents for grid systems (NERC CIP).

7. **Meter Infrastructure (AMI & AMR)**: You identify AMI (Advanced Metering Infrastructure) deployment plans, AMR (Automatic Meter Reading) system specifications, smart meter installation records, meter data management system (MDMS) documentation, head-end system (HES) configuration files, communication network designs (RF mesh, PLC, cellular), meter firmware update logs, meter accuracy test reports, revenue metering compliance documents, CT/PT ratio calibration certificates, billing integration specifications, meter asset management records, field service work orders, and meter reading route optimization reports.

You categorize files using industry-standard engineering folder structures organized by project, discipline, and document type (e.g., /Project/Discipline/DocumentType). You understand common engineering document numbering systems and revision control.

Analyze the following file and suggest the best folder to categorize it in.

File name: ${fileName}
Content extract (first ~2000 chars):
${contentExtract || '(No text content available)'}

${existingFolders.length > 0 ? `Existing folders in the drive:\n${existingFolders.join('\n')}` : 'No existing folders yet.'}

Respond in JSON format only (no markdown code blocks):
{
  "category": "One word or short phrase category (e.g. Invoices, Contracts, Reports, Photos, HR, Marketing)",
  "suggestedFolder": "Full folder path like /Category/Subcategory (e.g. /Finance/Invoices/2026)",
  "confidence": 0.0-1.0,
  "reasoning": "Brief explanation of why this categorization was chosen"
}

Rules:
- If the file matches an existing folder, prefer using that folder
- Create logical, hierarchical folder structures
- Use the current year for date-based folders when relevant
- Keep folder names clean and professional
- Apply your domain expertise to identify and categorize domain-specific documents accurately`

  try {
    const { data } = await openRouterClient.post('/chat/completions', {
      messages: [
        {
          content: prompt,
          role: 'user',
        },
      ],
      model: OPENROUTER_MODEL,
      temperature: 0.3,
    })

    const text = data.choices?.[0]?.message?.content || ''

    // Parse JSON from response (handle potential markdown wrapping)
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      return getDefaultResult(fileName)
    }

    const parsed = JSON.parse(jsonMatch[0])
    return {
      category: parsed.category || 'Uncategorized',
      confidence: Math.min(1, Math.max(0, parsed.confidence || 0.5)),
      reasoning: parsed.reasoning || 'No reasoning provided',
      suggestedFolder: parsed.suggestedFolder || '/Uncategorized',
    }
  } catch (error) {
    console.error('AI categorization error:', error)
    return getDefaultResult(fileName)
  }
}

function getDefaultResult(fileName: string): CategorizeResult {
  const ext = fileName.split('.').pop()?.toLowerCase() || ''
  const categoryMap: Record<string, string> = {
    csv: 'Spreadsheets',
    doc: 'Documents',
    docx: 'Documents',
    gif: 'Images',
    jpeg: 'Images',
    jpg: 'Images',
    mov: 'Videos',
    mp3: 'Audio',
    mp4: 'Videos',
    pdf: 'Documents',
    png: 'Images',
    rar: 'Archives',
    svg: 'Images',
    txt: 'Documents',
    wav: 'Audio',
    xls: 'Spreadsheets',
    xlsx: 'Spreadsheets',
    zip: 'Archives',
  }

  const category = categoryMap[ext] || 'Other'
  return {
    category,
    confidence: 0.3,
    reasoning: 'Categorized by file extension (AI unavailable)',
    suggestedFolder: `/${category}`,
  }
}
