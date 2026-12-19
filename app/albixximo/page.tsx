"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import { toPng } from "html-to-image"
import JSZip from "jszip"
import {
  UNION_DRIVER_NAMES_BY_RANK,
  UNION_DRIVERS_BY_RANK,
  getUnionDriverTeamCode,
} from "./data/unionDrivers"

type ExtractRow = {
  posGara: number
  pilota: string
  auto: string
  tempoTotaleGara: string
  distaccoDalPrimo: string
  migliorGiroGara: string
  tempoQualifica: string
  pole?: string
}

type QualiRow = {
  pos: number
  pilota: string
  auto: string
  tempo: string
  distacco: string
}

type DisplayRow = ExtractRow & {
  sourcePosGara: number
}

type UnionMeta = {
  gara: string
  lobby: string
  lega: string
}

const UNION_RANKS = [
  "STAR",
  "ELITE",
  "PRO GOLD",
  "PRO SILVER",
  "PRO AMA",
  "AMA",
] as const

const UNION_LOBBIES_BY_RANK = {
  STAR: ["A1", "A5", "A10", "A17", "A29", "A34"],
  ELITE: ["A2", "A8", "A12", "A18", "A30", "A35"],
  "PRO GOLD": ["A3", "A14", "A21", "A24", "A28", "A31"],
  "PRO SILVER": ["A4", "A9", "A13", "A22", "A25", "A36"],
  "PRO AMA": ["A6", "A15", "A16", "A20", "A26", "A32"],
  AMA: ["A7", "A11", "A19", "A23", "A27", "A33"],
} as const

const UNION_PROVISIONAL_DAYS = {
  lunedi: ["A1", "A2", "A3", "A4", "A5", "A6", "A7"],
  martedi: ["A8", "A9", "A10", "A11", "A12", "A13", "A14", "A15"],
  mercoledi: ["A16", "A17", "A18", "A19", "A20", "A21", "A22"],
  giovedi: ["A23", "A24", "A25", "A26", "A27", "A28", "A29", "A30"],
  venerdi: ["A31", "A32", "A33", "A34", "A35", "A36"],
} as const

const UNION_PROVISIONAL_CIRCUITS: Record<number, string> = {
  1: "Red Bull Ring",
  2: "Watkins Glen",
  3: "Suzuka Circuit",
  4: "Autopolis",
  5: "Nürburgring GP",
}

type UnionRankKey = typeof UNION_RANKS[number]

const UNION_RANK_LABELS: Record<UnionRankKey, string> = {
  STAR: "STAR",
  ELITE: "ELITE",
  "PRO GOLD": "PRO GOLD",
  "PRO SILVER": "PRO SILVER",
  "PRO AMA": "PRO AMA",
  AMA: "AMA",
}

type ChampionshipLeagueKey = UnionRankKey

type UnionSuperfinalsDriver = {
  team: string
  pilota: string
}

type UnionSuperfinalsRoster = Record<
  ChampionshipLeagueKey,
  UnionSuperfinalsDriver[]
>

const UNION_SUPERFINALS_INITIAL: UnionSuperfinalsRoster = {
  STAR: [
    { team: "GTID", pilota: "A.D’Alba" },
    { team: "PRT", pilota: "PRT_Lee Boon" },
    { team: "PRT", pilota: "S.Mancabelli" },
    { team: "PRT", pilota: "FittipaldiBalex6" },
    { team: "GTRC", pilota: "GTRC_Emilios98" },
    { team: "GTRC", pilota: "GTRC-MIKY" },
    { team: "EVO", pilota: "EVO_lama85" },
    { team: "GTV", pilota: "InuyashaGodYokai" },
    { team: "PBC", pilota: "M. Pennisi" },
    { team: "PRT", pilota: "ValMar" },
    { team: "RSR", pilota: "C.Zuccaro" },
    { team: "PRT", pilota: "PRT_Perdinci" },
    { team: "ARC", pilota: "ARC-VintageAR" },
    { team: "DCT", pilota: "DCT-Ziototoooo" },
  ],

  ELITE: [
    { team: "RCE", pilota: "RCE_DarkneSS" },
    { team: "PRT", pilota: "Sulimanov" },
    { team: "PRT", pilota: "FrRoGaMeR" },
    { team: "GTRC", pilota: "GTRC- TROTOTEK" },
    { team: "RSR", pilota: "C.Leclecca" },
    { team: "BCSC", pilota: "ITA_SOLID_SNAKE" },
        { team: "SMI", pilota: "SMI-Lellobello" },
    { team: "RCE", pilota: "RCE_Seccoide87" },
    { team: "GTID", pilota: "G.Altin" },
    { team: "GTID", pilota: "GTIDsacco72" },
    { team: "PRT", pilota: "H7-25 YT" },
    { team: "MFC", pilota: "castoshi" },
    { team: "CBR", pilota: "M. Busato" },
    { team: "PRT", pilota: "VeGe" },
  ],

  "PRO GOLD": [
    { team: "RCE", pilota: "RCE_Patrick85" },
    { team: "RSR", pilota: "Mat-bull11" },
    { team: "PRT", pilota: "G. Bozzo" },
    { team: "PRT", pilota: "Ferro77" },
    { team: "CBR", pilota: "CBR_Samu12" },
    { team: "RMT", pilota: "RMT-Axel K" },
    { team: "GTID", pilota: "GTID_Ale #77" },
    { team: "RRT", pilota: "Pazzatu" },
    { team: "RCE", pilota: "RCE_Leobustv" },
    { team: "CBR", pilota: "CBR_Paolucci" },
    { team: "PRT", pilota: "Zak" },
    { team: "CBR", pilota: "CBR_Mava" },
    { team: "PRT", pilota: "Focuss" },
    { team: "RRT", pilota: "Cristian" },
  ],

  "PRO SILVER": [
    { team: "SMI", pilota: "SMI_DENI_BURIDA" },
    { team: "SMI", pilota: "SMI_Maximuccio73" },
    { team: "SRT", pilota: "Dome98" },
    { team: "SRT", pilota: "Lok" },
    { team: "CBR", pilota: "M.Gatti" },
    { team: "CBR", pilota: "CBR_BAFFOKILLER_" },
    { team: "OES", pilota: "Alex" },
    { team: "CBR", pilota: "Sintoh87" },
    { team: "RCE", pilota: "RCE_fabryct90" },
    { team: "SMI", pilota: "SMI_Gas89" },
    { team: "OES", pilota: "Pinpinella95" },
    { team: "GTRC", pilota: "GTRC-Checco" },
    { team: "TLM", pilota: "TLM_Jet-morello" },
    { team: "GTID", pilota: "GTID-Vinc3Clerc" },
  ],

  "PRO AMA": [
    { team: "GTID", pilota: "Xelavr6" },
    { team: "SMI", pilota: "SMI_Jackengi" },
    { team: "RRT", pilota: "RRT_SNERZZZ" },
    { team: "PRT", pilota: "Mastro" },
    { team: "MMS", pilota: "MMS_DpGurney78" },
    { team: "CBR", pilota: "CBR_Clesh555" },
    { team: "CBR", pilota: "Simoneval8" },
    { team: "RMT", pilota: "Fabrifox99" },
    { team: "FMC", pilota: "Fmc_Fulminato199" },
    { team: "SRT", pilota: "Zagaracing" },
    { team: "SCGT", pilota: "SCGT Basilio" },
    { team: "ARC", pilota: "ARC-TheHammer44" },
    { team: "RMT", pilota: "Micius" },
    { team: "RMT", pilota: "LID_Nelloz" },
  ],

  AMA: [
    { team: "GTID", pilota: "Ice_Fire" },
    { team: "PRT", pilota: "Simoppr" },
    { team: "CBR", pilota: "CBR_FELIX" },
    { team: "SRT", pilota: "Yanuzzo_44" },
    { team: "FFM", pilota: "R.Napoletano" },
    { team: "DCT", pilota: "DCT_R.Leta" },
    { team: "ARC", pilota: "TRT-Bingo" },
    { team: "SCGT", pilota: "S.Buccheri" },
    { team: "GTV", pilota: "GTSCode" },
    { team: "SCGT", pilota: "Gass95" },
    { team: "PRT", pilota: "Step87" },
    { team: "RRT", pilota: "RRT_muso_2692_gt" },
    { team: "SCGT", pilota: "domydero" },
    { team: "PRT", pilota: "Luca R72" },
  ],
}

function sortUnionSuperfinalsDrivers(
  drivers: UnionSuperfinalsDriver[]
): UnionSuperfinalsDriver[] {
  return [...drivers].sort((a, b) =>
    a.pilota.localeCompare(b.pilota, "it", {
      sensitivity: "base",
      numeric: true,
    })
  )
}

type DgMeasureType = "NONE" | "P" | "S" | "P_S" | "INFONDATO"
type DgSpecialMeasure =
  | "NEXT_RACE_DSQ"
  | "NEXT_RACE_GRID_MINUS_5"
  | "NEXT_QUALIFYING_DSQ"
  | "CURRENT_RACE_DSQ"
  | "UNAUTHORIZED_STICKERS"

type DgSpecialMeasureMap =
  Record<string, DgSpecialMeasure>

type SavedLeagueSnapshot = {
  savedAt: string
  league: ChampionshipLeagueKey
  raceNumber: number
  expectedDrivers: string[]
    csv: string
  rows: ExtractRow[]
  qualiRows?: QualiRow[]
  finalRows: DisplayRow[]
  unionMeta: UnionMeta
penalties: PenaltyMap
dgMeasureTypes?: Record<string, DgMeasureType>
dgSpecialMeasures?: DgSpecialMeasureMap
dgUnfoundedPilots?: string[]
lapOverrides: Record<string, string>
  dnfOverrides: DnfOverrideMap
absenceOverrides: AbsenceOverrideMap
verifiedAbsences?: Record<string, boolean>
manualDsqOverrides: ManualDsqOverrideMap
manualGaraOverride: string
  manualLegaOverride: string
  manualPilotOverrides: Record<number, string>
  manualAutoOverrides: Record<number, string>
  manualDistaccoOverrides: Record<number, string>
  manualQualiOverrides: Record<number, string>
  bestQuali: string
  bestRaceLap: string
  winner: string
}

type SavedLobbyState = Partial<Record<string, SavedLeagueSnapshot>>

type SavedRaceState = Partial<Record<ChampionshipLeagueKey, SavedLobbyState>>

// FINALI: archivio indipendente dalle Gare 1–5.
// Una sola lobby per ciascuna delle sei leghe.
type UnionFinalsState = Partial<
  Record<ChampionshipLeagueKey, SavedLeagueSnapshot>
>

type ExpectedDriversByLobby = Partial<
  Record<
    number,
    Partial<
      Record<
        ChampionshipLeagueKey,
        Partial<Record<string, string[]>>
      >
    >
  >
>


type ChampionshipState = {
  races: Partial<Record<number, SavedRaceState>>
  finals?: UnionFinalsState
  finalsExpectedDrivers?: Partial<Record<ChampionshipLeagueKey, string[]>>

  roundMovements: Partial<Record<number, RoundMovementState>>
  expectedDrivers: ExpectedDriversByLobby
  driverCars: Record<string, string>
  closedLobbies?: Record<string, number>
incompleteLobbies?: Record<string, number>
}

type ChampionshipCellStatus =
  | "DNF"
  | "DNF-I"
  | "DNFV"
  | "NC"
  | "DNP"
  | "ASS-I"
| "ASS-G"
  | "BOX"
  | "DSQ"
  | "DOPPIATO"

type ChampionshipRaceCell = {
  position: number | null
  status: ChampionshipCellStatus | null
  pp: boolean
  gv: boolean
  points: number
  rawText?: string
  specialMovement?: "promote" | "relegate" | null
}

type DriverChampionshipRow = {
  pilota: string
  league: string
  baselinePoints: number
  racePoints: Record<number, number>
  raceResults: Partial<Record<number, ChampionshipRaceCell>>
  totalPoints: number
  racesCounted: number
}

type DriverLeagueMap = Record<ChampionshipLeagueKey, string[]>
type UnionDriverTeamOverrideMap = Record<string, string>
type DriverAliasMap = Record<ChampionshipLeagueKey, Record<string, string>>

type MovementType = "promote" | "relegate"
type MovementDrawerAction = "move" | "swap" | "replace_remove"

type LeagueMovementEntry = {
  driverName: string
  fromLeague: ChampionshipLeagueKey
  toLeague: ChampionshipLeagueKey
  type: MovementType
  drawerAction: MovementDrawerAction
  targetDriverName: string | null
}

type RoundMovementState = Partial<Record<ChampionshipLeagueKey, LeagueMovementEntry[]>>

type UnresolvedDriverCandidate = {
  id: string
  rawName: string
  normalizedRawName: string
  league: ChampionshipLeagueKey
  suggestedOfficialName: string
  suggestedScore: number
}

type BackupFile = {
  version: number
  savedAt: string
  championshipState: ChampionshipState
  currentRace: number
selectedLeague: ChampionshipLeagueKey
selectedLobby?: string
exportTexts: {
    mainTitle: string
    sideLabel: string
    subtitle: string
  }
  
  driverLeagueMap: DriverLeagueMap
driverAliasMap: DriverAliasMap
driverTeamOverrides: UnionDriverTeamOverrideMap
uploadedLeagueHtmls: Partial<Record<ChampionshipLeagueKey, string>>
}

type PenaltyMap = Record<string, number>
type DnfOverrideValue = "NC" | "BOX"
type DnfOverrideMap = Record<string, DnfOverrideValue>
type AbsenceOverrideValue = "ASS-I" | "ASS-G"
type AbsenceOverrideMap = Record<string, AbsenceOverrideValue>
type ManualDsqOverrideMap = Record<string, boolean>

const UNION_RACE_OPTIONS = [
  { value: 1, label: "Gara 1" },
  { value: 2, label: "Gara 2" },
  { value: 3, label: "Gara 3" },
  { value: 4, label: "Gara 4" },
  { value: 5, label: "Gara 5" },
] as const

type MatchFieldStatus = "ok" | "warn" | "error"

type PrtMatchSummary = {
  overallStatus: "ok" | "warn" | "error"
  percentage: number
  fields: {
    posizione: MatchFieldStatus
    pilota: MatchFieldStatus
    auto: MatchFieldStatus
    distacchi: MatchFieldStatus
    pp: MatchFieldStatus
    gv: MatchFieldStatus
    gara: MatchFieldStatus
    lobby: MatchFieldStatus
    lega: MatchFieldStatus
  }
  notes: string[]
}

function statusBadge(status: MatchFieldStatus) {
  if (status === "ok") return "✅"
  if (status === "warn") return "⚠️"
  return "❌"
}

function overallBoxStyle(status: "ok" | "warn" | "error"): React.CSSProperties {
  if (status === "ok") {
    return {
      background: "rgba(34,197,94,0.14)",
      border: "1px solid rgba(34,197,94,0.45)",
      color: "#dcfce7",
    }
  }

  if (status === "warn") {
    return {
      background: "rgba(250,204,21,0.12)",
      border: "1px solid rgba(250,204,21,0.45)",
      color: "#fef3c7",
    }
  }

  return {
    background: "rgba(239,68,68,0.14)",
    border: "1px solid rgba(239,68,68,0.45)",
    color: "#fee2e2",
  }
}

function matchCellStyle(status: MatchFieldStatus): React.CSSProperties {
  if (status === "ok") {
    return {
      background: "linear-gradient(180deg, rgba(0,255,120,0.18), rgba(0,0,0,0.25))",
      border: "1px solid rgba(0,255,120,0.35)",
      boxShadow: "0 0 12px rgba(0,255,120,0.18)",
      color: "#ecfff5",
    }
  }

  if (status === "warn") {
    return {
      background: "linear-gradient(180deg, rgba(255,215,0,0.18), rgba(0,0,0,0.25))",
      border: "1px solid rgba(255,215,0,0.35)",
      boxShadow: "0 0 12px rgba(255,215,0,0.16)",
      color: "#fff8dc",
    }
  }

  return {
    background: "linear-gradient(180deg, rgba(255,80,80,0.18), rgba(0,0,0,0.25))",
      border: "1px solid rgba(255,80,80,0.35)",
      boxShadow: "0 0 12px rgba(255,80,80,0.14)",
      color: "#fff1f1",
    }
}

function getPointsForUnionRow(r: ExtractRow, bestRaceLap: string): number {
  const basePointsMap: Record<number, number> = {
    1: 30,
    2: 26,
    3: 22,
    4: 18,
    5: 16,
    6: 14,
    7: 12,
    8: 10,
    9: 8,
    10: 6,
    11: 4,
    12: 2,
    13: 1,
    14: 0,
  }

  const isPole = (r.pole || "").trim().toUpperCase() === "POLE"
  const bestLapTime = (bestRaceLap.split("  ").pop() || "").trim()
  const isBestLap = !!bestLapTime && (r.migliorGiroGara || "").trim() === bestLapTime

  let points = basePointsMap[r.posGara] ?? 0

  if (isPole) points += 1
  if (isBestLap) points += 1

  return points
}

function TableCell({
  children,
  align,
  mono,
  dim,
  style,
  exporting = false,
}: {
  children: React.ReactNode
  align?: "left" | "center" | "right"
  mono?: boolean
  dim?: boolean
  style?: React.CSSProperties
  exporting?: boolean
}) {
  return (
    <td
      style={{
        padding: exporting ? "9px 9px" : "8px 6px",
        borderBottom: "1px solid rgba(255,255,255,0.08)",
        textAlign: align ?? "left",
        fontFamily: mono ? "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" : undefined,
        fontSize: exporting ? 13 : 12,
        opacity: dim ? 0.75 : 0.95,
        verticalAlign: "middle",
        ...style,
      }}
    >
      {children}
    </td>
  )
}

function parseMmSsMmm(s: string): number | null {
  const m = s.match(/^(\d+):(\d{2})\.(\d{3})$/)
  if (!m) return null
  const mm = Number(m[1])
  const ss = Number(m[2])
  const ms = Number(m[3])
  if ([mm, ss, ms].some(Number.isNaN)) return null
  return (mm * 60 + ss) * 1000 + ms
}

function parseAbsoluteRaceTimeMs(s: string): number | null {
  const t = (s || "").trim()
  if (!t) return null
  if (t.startsWith("+")) return null
  if (/^(NC|DNF|DNF-I|DNFV|ASS-I|ASS-G|BOX|DSQ)$/i.test(t)) return null
  if (/^\d+giro$/i.test(t)) return null

  const hms = t.match(/^(\d+):(\d{2}):(\d{2})\.(\d{3})$/)
  if (hms) {
    const hh = Number(hms[1])
    const mm = Number(hms[2])
    const ss = Number(hms[3])
    const ms = Number(hms[4])
    if ([hh, mm, ss, ms].some(Number.isNaN)) return null
    return (hh * 3600 + mm * 60 + ss) * 1000 + ms
  }

  const msOnly = t.match(/^(\d+):(\d{2})\.(\d{3})$/)
  if (msOnly) {
    const mm = Number(msOnly[1])
    const ss = Number(msOnly[2])
    const ms = Number(msOnly[3])
    if ([mm, ss, ms].some(Number.isNaN)) return null
    return (mm * 60 + ss) * 1000 + ms
  }

  return null
}

function parseGapToMs(s: string): number | null {
  const raw = (s || "").trim()
  if (!raw) return null

  const t = raw.replace(/\s+/g, "")
  if (!t.startsWith("+")) return null

  const body = t.slice(1)

  const mmss = body.match(/^(\d+):(\d{2})\.(\d{3})$/)
  if (mmss) {
    const mm = Number(mmss[1])
    const ss = Number(mmss[2])
    const ms = Number(mmss[3])
    if ([mm, ss, ms].some(Number.isNaN)) return null
    return (mm * 60 + ss) * 1000 + ms
  }

  const ssOnly = body.match(/^(\d{1,2})\.(\d{3})$/)
  if (ssOnly) {
    const ss = Number(ssOnly[1])
    const ms = Number(ssOnly[2])
    if ([ss, ms].some(Number.isNaN)) return null
    return ss * 1000 + ms
  }

  return null
}

function parseManualLeaderGapInputMs(s: string): number | null {
  const t = (s || "").trim()
  if (!t) return null

  const mmss = t.match(/^(\d+):(\d{2})\.(\d{3})$/)
  if (!mmss) return null

  const mm = Number(mmss[1])
  const ss = Number(mmss[2])
  const ms = Number(mmss[3])

  if ([mm, ss, ms].some(Number.isNaN)) return null
  return (mm * 60 + ss) * 1000 + ms
}

function formatAbsoluteRaceTime(ms: number): string {
  const totalMs = Math.max(0, Math.round(ms))
  const hours = Math.floor(totalMs / 3600000)
  const minutes = Math.floor((totalMs % 3600000) / 60000)
  const seconds = Math.floor((totalMs % 60000) / 1000)
  const millis = totalMs % 1000

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${String(millis).padStart(3, "0")}`
  }

  const totalMinutes = Math.floor(totalMs / 60000)
  return `${totalMinutes}:${String(seconds).padStart(2, "0")}.${String(millis).padStart(3, "0")}`
}

function formatGapFromLeader(ms: number): string {
  const totalMs = Math.max(0, Math.round(ms))
  const totalMinutes = Math.floor(totalMs / 60000)
  const seconds = Math.floor((totalMs % 60000) / 1000)
  const millis = totalMs % 1000

  if (totalMinutes > 0) {
    return `+${totalMinutes}:${String(seconds).padStart(2, "0")}.${String(millis).padStart(3, "0")}`
  }

  return `+${String(seconds).padStart(2, "0")}.${String(millis).padStart(3, "0")}`
}

function formatPenaltyDisplay(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds || 0))
  const mm = Math.floor(safe / 60)
  const ss = safe % 60
  return `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}.000`
}

function tempoLikeGt7(r: ExtractRow) {
  if (r.posGara === 1) return r.tempoTotaleGara || "-"
  return r.distaccoDalPrimo || "-"
}

function normalizePilot(s: string) {
  return (s || "").trim().toLowerCase()
}

function getPrtRowStableKey(sourcePosGara: number) {
  return `row-${sourcePosGara}`
}

function normalizeLeagueKey(value: string): ChampionshipLeagueKey | null {
  const v = String(value || "").trim().toUpperCase()

  if (v === "STAR") return "STAR"
  if (v === "ELITE") return "ELITE"
  if (v === "PRO GOLD") return "PRO GOLD"
  if (v === "PRO SILVER") return "PRO SILVER"
  if (v === "PRO AMA") return "PRO AMA"
  if (v === "AMA") return "AMA"

  return null
}

function normalizeDriverLookupName(value: string) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
}

const UNION_GR2_CARS = [
  "RC F GT500 '16",
  "GT-R NISMO GT500 '16",
  "RS 5 Turbo DTM '19",
  "NSX CONCEPT-GT '16",
  "GT-One (TS020) '99",
  "NSX GT500 '08",
  "GT-R GT500 '08",
  "CLK-LM '98",
  "SC430 GT500 '08",
  "McLaren F1 GTR Race Car '97",
] as const

function normalizeUnionCarName(value: string) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[^a-z0-9]/g, "")
}

function applyQualiRaceAliasToRows(
  rows: ExtractRow[],
  qualiRows: QualiRow[],
  fromQualiName: string,
  toRaceName: string
): ExtractRow[] {
  const quali = qualiRows.find(
    (q) => normalizeDriverLookupName(q.pilota) === normalizeDriverLookupName(fromQualiName)
  )

  if (!quali) return rows

  return rows.map((row) => {
    const isTargetRacePilot =
      normalizeDriverLookupName(row.pilota) === normalizeDriverLookupName(toRaceName)

    const isOldPole =
      (row.pole || "").trim().toUpperCase() === "POLE"

    return {
      ...row,
      tempoQualifica: isTargetRacePilot ? quali.tempo : row.tempoQualifica,
      pole: isTargetRacePilot ? "POLE" : isOldPole ? "" : row.pole,
    }
  })
}

function levenshteinDistance(a: string, b: string): number {
  const aa = String(a || "")
  const bb = String(b || "")

  if (aa === bb) return 0
  if (!aa.length) return bb.length
  if (!bb.length) return aa.length

  const matrix = Array.from({ length: aa.length + 1 }, () =>
    Array(bb.length + 1).fill(0)
  )

  for (let i = 0; i <= aa.length; i++) matrix[i][0] = i
  for (let j = 0; j <= bb.length; j++) matrix[0][j] = j

  for (let i = 1; i <= aa.length; i++) {
    for (let j = 1; j <= bb.length; j++) {
      const cost = aa[i - 1] === bb[j - 1] ? 0 : 1

      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      )
    }
  }

  return matrix[aa.length][bb.length]
}

function findBestUnionCarMatch(rawCarName: string): {
  officialName: string
  score: number
  isSafeAutoMatch: boolean
} | null {
  const raw = normalizeUnionCarName(rawCarName)

  if (!raw) return null

  const candidates = UNION_GR2_CARS.map((officialName) => {
    const official = normalizeUnionCarName(officialName)

    if (raw === official) {
      return {
        officialName,
        score: 1,
      }
    }

    const distance = levenshteinDistance(raw, official)
    const maxLen = Math.max(raw.length, official.length)

    return {
      officialName,
      score: maxLen > 0 ? 1 - distance / maxLen : 0,
    }
  }).sort((a, b) => b.score - a.score)

  const best = candidates[0]
  const second = candidates[1]

  if (!best) return null

  const gap = second ? best.score - second.score : best.score

  const isSafeAutoMatch =
    best.score === 1 ||
    (best.score >= 0.88 && gap >= 0.08)

  return {
    officialName: best.officialName,
    score: best.score,
    isSafeAutoMatch,
  }
}

function buildUnionDriverCarsFromRaces(
  races: ChampionshipState["races"]
): Record<string, string> {
  const driverCars: Record<string, string> = {}

  for (let raceNumber = 1; raceNumber <= 5; raceNumber++) {
    const raceState = races[raceNumber]
    if (!raceState) continue

    for (const league of UNION_RANKS) {
      const lobbyState = raceState[league]
      if (!lobbyState) continue

      for (const snapshot of Object.values(lobbyState)) {
        if (!snapshot) continue

        for (const row of snapshot.finalRows || []) {
          const pilot = normalizeDriverLookupName(row.pilota)
          const car = String(row.auto || "").trim()

          const isOfficialUnionCar = UNION_GR2_CARS.some(
            (officialCar) => officialCar === car
          )

          if (
            pilot &&
            isOfficialUnionCar &&
            !driverCars[pilot]
          ) {
            driverCars[pilot] = car
          }
        }
      }
    }
  }

  return driverCars
}

function computeDriverSimilarityScore(rawName: string, officialName: string) {
  const raw = normalizeDriverLookupName(rawName)
  const official = normalizeDriverLookupName(officialName)

  if (!raw || !official) return 0
  if (raw === official) return 1

  const rawInOfficial = official.includes(raw)
  const officialInRaw = raw.includes(official)

  if (rawInOfficial || officialInRaw) {
    const shorter = Math.min(raw.length, official.length)
    const longer = Math.max(raw.length, official.length)
    const ratio = shorter / longer

    if (shorter >= 5 && ratio >= 0.45) {
      return 0.96 + Math.min(0.03, ratio * 0.03)
    }
  }

  const distance = levenshteinDistance(raw, official)
  const maxLen = Math.max(raw.length, official.length)
  let score = 1 - distance / maxLen

  if (raw[0] === official[0]) score += 0.02
  if (raw.slice(0, 4) === official.slice(0, 4)) score += 0.03
  if (raw.slice(-2) === official.slice(-2)) score += 0.02

  return Math.min(score, 0.99)
}

function findBestOfficialPilotMatch(
  rawName: string,
  officialPilots: string[]
): {
  officialName: string
  score: number
  isSafeAutoMatch: boolean
} | null {
  const raw = normalizeDriverLookupName(rawName)
  if (!raw) return null

  const ranked = officialPilots
    .map((pilot) => ({
      officialName: pilot,
      normalized: normalizeDriverLookupName(pilot),
      score: computeDriverSimilarityScore(rawName, pilot),
    }))
    .filter((item) => item.normalized)
    .sort((a, b) => b.score - a.score)

  const best = ranked[0]
  const second = ranked[1]

  if (!best) return null

  const exact = raw === best.normalized
  const rawContained = best.normalized.includes(raw) || raw.includes(best.normalized)

  let minScore = 0.88
  if (raw.length >= 8) minScore = 0.80
  else if (raw.length >= 5) minScore = 0.85
  else minScore = 0.93

  if (rawContained && raw.length >= 5) {
    minScore = Math.min(minScore, 0.90)
  }

  const gap = second ? best.score - second.score : 1
  const minGap = best.score >= 0.96 ? 0.02 : 0.06

  const isSafeAutoMatch =
    exact ||
    (
      best.score >= minScore &&
      (gap >= minGap || !second)
    )

  return {
    officialName: best.officialName,
    score: best.score,
    isSafeAutoMatch,
  }
}

function isDoppiatoValue(value: string) {
  const t = (value || "").trim().toUpperCase()
  return /^\d+GIRO$/i.test(t) || t === "DOPPIATO"
}

function parseCsvLine(line: string) {
  const out: string[] = []
  let cur = ""
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const ch = line[i]

    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
      continue
    }

    if (ch === "," && !inQuotes) {
      out.push(cur)
      cur = ""
      continue
    }

    cur += ch
  }

  out.push(cur)
  return out.map((v) => v.trim())
}

function csvEscape(value: string | number) {
  const s = String(value ?? "")
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`
  }
  return s
}

function parseCsvRows(csv: string): ExtractRow[] {
  const text = (csv || "").trim()
  if (!text) return []

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)

  if (lines.length < 2) return []

  const header = parseCsvLine(lines[0])
  const idx = {
    posGara: header.indexOf("posGara"),
    pilota: header.indexOf("pilota"),
    auto: header.indexOf("auto"),
    tempoTotaleGara: header.indexOf("tempoTotaleGara"),
    distaccoDalPrimo: header.indexOf("distaccoDalPrimo"),
    migliorGiroGara: header.indexOf("migliorGiroGara"),
    tempoQualifica: header.indexOf("tempoQualifica"),
    pole: header.indexOf("pole"),
  }

  return lines.slice(1).map((line) => {
    const cols = parseCsvLine(line)
    const posRaw = idx.posGara >= 0 ? cols[idx.posGara] ?? "" : ""
    const posNum = Number(posRaw)

    return {
      posGara: Number.isFinite(posNum) ? posNum : 0,
      pilota: idx.pilota >= 0 ? cols[idx.pilota] ?? "" : "",
      auto: idx.auto >= 0 ? cols[idx.auto] ?? "" : "",
      tempoTotaleGara: idx.tempoTotaleGara >= 0 ? cols[idx.tempoTotaleGara] ?? "" : "",
      distaccoDalPrimo: idx.distaccoDalPrimo >= 0 ? cols[idx.distaccoDalPrimo] ?? "" : "",
      migliorGiroGara: idx.migliorGiroGara >= 0 ? cols[idx.migliorGiroGara] ?? "" : "",
      tempoQualifica: idx.tempoQualifica >= 0 ? cols[idx.tempoQualifica] ?? "" : "",
      pole: idx.pole >= 0 ? cols[idx.pole] ?? "" : "",
    }
  })
}

function buildCsvFromRows(rows: ExtractRow[], unionMeta: UnionMeta) {
  const header = ["#", "Nome pilota", "Auto", "Distacchi", "-PP-", "-GV-", "Gara", "Lobby", "Rank"]

  const bestRaceLapMs = rows.reduce<number | null>((best, r) => {
    const ms = parseMmSsMmm((r.migliorGiroGara || "").trim())
    if (ms == null) return best
    if (best == null || ms < best) return ms
    return best
  }, null)

  const body = rows.map((r) => {
    const isPole = (r.pole || "").trim().toUpperCase() === "POLE"
    const raceLapMs = parseMmSsMmm((r.migliorGiroGara || "").trim())
    const isBestLap = bestRaceLapMs != null && raceLapMs != null && raceLapMs === bestRaceLapMs

    const distacco =
      r.posGara === 1
        ? (r.tempoTotaleGara || "-")
        : (r.distaccoDalPrimo || "-")

    return [
      csvEscape(r.posGara),
      csvEscape(r.pilota || ""),
      csvEscape(r.auto || ""),
      csvEscape(distacco),
      csvEscape(isPole ? "PP" : ""),
      csvEscape(isBestLap ? "GV" : ""),
      csvEscape(unionMeta.gara || ""),
      csvEscape(unionMeta.lobby || ""),
      csvEscape(unionMeta.lega || ""),
    ].join(",")
  })

  return [header.join(","), ...body].join("\n")
}

function isNonComparableRaceValue(value: string) {
  const t = (value || "").trim()
  if (!t) return true
  if (/^(NC|DNF|DNF-I|DNFV|DNP|ASS-I|ASS-G|BOX|DSQ)$/i.test(t)) return true
  if (/^\d+giro$/i.test(t)) return true
  if (/^DOPPIATO$/i.test(t)) return true
  return false
}

function isRowComparable(row: ExtractRow, leaderMs: number | null) {
  if (leaderMs == null) return false

  const tempoShown = tempoLikeGt7(row)
  if (isNonComparableRaceValue(tempoShown)) return false

  if (row.posGara === 1) {
    return parseAbsoluteRaceTimeMs(row.tempoTotaleGara) != null
  }

  const abs = parseAbsoluteRaceTimeMs(row.tempoTotaleGara)
  if (abs != null) return true

  return parseGapToMs(row.distaccoDalPrimo) != null
}

function resolveComparableRaceMs(row: ExtractRow, leaderMs: number) {
  if (row.posGara === 1) {
    return parseAbsoluteRaceTimeMs(row.tempoTotaleGara)
  }

  const abs = parseAbsoluteRaceTimeMs(row.tempoTotaleGara)
  if (abs != null) return abs

  const gap = parseGapToMs(row.distaccoDalPrimo)
  if (gap != null) return leaderMs + gap

  return null
}
function HeaderBadge({
  label,
  value,
  variant,
  exporting = false,
}: {
  label: string
  value: string
  variant: "gold" | "violet" | "silver"
  exporting?: boolean
}) {
  const palette =
    variant === "gold"
      ? {
          border: "rgba(255,215,0,0.70)",
          glow: "rgba(255,215,0,0.16)",
          tagBg: "rgba(255,215,0,0.10)",
          tagBorder: "rgba(255,215,0,0.28)",
          tagText: "#ffe58a",
        }
      : variant === "silver"
        ? {
            border: "rgba(210,215,225,0.72)",
            glow: "rgba(210,215,225,0.18)",
            tagBg: "rgba(210,215,225,0.10)",
            tagBorder: "rgba(210,215,225,0.24)",
            tagText: "#f3f6fb",
          }
        : {
            border: "rgba(160,90,255,0.70)",
            glow: "rgba(160,90,255,0.14)",
            tagBg: "rgba(160,90,255,0.10)",
            tagBorder: "rgba(160,90,255,0.28)",
            tagText: "#dfc2ff",
          }

  const rawValue = String(value || "").trim()
  const parts = rawValue.split(/\s{2,}/)
  const mainValue = parts[0] || "-"
  const secondaryValue = parts[1] || ""

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: exporting ? 12 : 10,
        flexWrap: "nowrap",
        whiteSpace: "nowrap",
      }}
    >
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          padding: exporting
            ? variant === "silver"
              ? "10px 16px"
              : "9px 14px"
            : variant === "silver"
              ? "8px 12px"
              : "7px 11px",
          borderRadius: 999,
          border: `1px solid ${palette.border}`,
          background: "rgba(0,0,0,0.20)",
          boxShadow: `0 0 22px ${palette.glow}`,
          color: "white",
          fontWeight: 900,
          fontSize: exporting
            ? variant === "silver"
              ? 15
              : 14
            : variant === "silver"
              ? 13
              : 12,
          letterSpacing: 0.6,
          textTransform: "uppercase",
          whiteSpace: "nowrap",
          flexShrink: 0,
        }}
      >
        {label}
      </span>

      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: exporting ? 8 : 7,
          color: "white",
          whiteSpace: "nowrap",
          flexShrink: 0,
          fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
        }}
      >
        <span
          style={{
            fontWeight: 900,
            fontSize: exporting ? 16 : 14,
            letterSpacing: 0.2,
          }}
        >
          {mainValue || "-"}
        </span>

        {secondaryValue ? (
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              padding: exporting ? "4px 10px" : "3px 8px",
              borderRadius: 999,
              background: palette.tagBg,
              border: `1px solid ${palette.tagBorder}`,
              color: palette.tagText,
              fontWeight: 800,
              fontSize: exporting ? 13 : 11,
              letterSpacing: 0.15,
              fontVariantNumeric: "tabular-nums",
              boxShadow: `0 0 12px ${palette.glow}`,
              lineHeight: 1,
            }}
          >
            {secondaryValue}
          </span>
        ) : null}
      </span>
    </div>
  )
}

function Separator({ exporting = false }: { exporting?: boolean }) {
  return (
    <span
      style={{
        display: "inline-block",
        width: 2,
        height: exporting ? 32 : 30,
        margin: exporting ? "0 12px" : "0 10px",
        borderRadius: 2,
        background: "linear-gradient(to bottom, transparent, rgba(210,215,225,0.9), transparent)",
        boxShadow: "0 0 6px rgba(210,215,225,0.35)",
        flexShrink: 0,
      }}
    />
  )
}

function Pill({
  left,
  right,
  variant,
  exporting = false,
  compact = false,
}: {
  left: string
  right?: string
  variant: "gold" | "violet" | "orange" | "teal" | "fuchsia" | "dsq" | "dnp" | "absenceRed"
  exporting?: boolean
  compact?: boolean
}) {
  const styles: Record<typeof variant, React.CSSProperties> = {
    gold: {
      background: "rgba(255,215,0,0.92)",
      border: "1px solid rgba(255,215,0,0.55)",
      boxShadow: "0 0 22px rgba(255,215,0,0.20)",
    },
    violet: {
      background: "rgba(160,90,255,0.92)",
      border: "1px solid rgba(160,90,255,0.55)",
      boxShadow: "0 0 22px rgba(160,90,255,0.18)",
    },
    orange: {
      background: "rgba(255,165,0,0.92)",
      border: "1px solid rgba(255,165,0,0.55)",
      boxShadow: "0 0 22px rgba(255,165,0,0.16)",
    },
    teal: {
      background: "rgba(64,224,208,0.92)",
      border: "1px solid rgba(64,224,208,0.55)",
      boxShadow: "0 0 22px rgba(64,224,208,0.14)",
    },
    fuchsia: {
      background: "rgba(255,0,128,0.92)",
      border: "1px solid rgba(255,0,128,0.55)",
      boxShadow: "0 0 22px rgba(255,0,128,0.18)",
    },
    absenceRed: {
  background: "rgba(220,53,69,0.92)",
  border: "1px solid rgba(220,53,69,0.60)",
  boxShadow: "0 0 22px rgba(220,53,69,0.24)",
},
    dsq: {
      background: "rgba(255,0,255,0.92)",
      border: "1px solid rgba(255,0,255,0.60)",
      boxShadow: "0 0 22px rgba(255,0,255,0.30)",
    },
    dnp: {
      background: "rgba(144,238,144,0.92)",
      border: "1px solid rgba(144,238,144,0.58)",
      boxShadow: "0 0 22px rgba(144,238,144,0.18)",
    },
  }

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: exporting && compact ? 8 : exporting ? 12 : 10,

        padding:
          exporting && compact
            ? "6px 12px"
            : exporting
              ? "10px 16px"
              : "8px 12px",

        borderRadius: 14,

        fontSize:
          exporting && compact
            ? 12
            : exporting
              ? 14
              : 13,

        fontWeight: 900,
        letterSpacing: 0.6,
        textTransform: "uppercase",
        whiteSpace: "nowrap",
        color:
  variant === "dsq" || variant === "fuchsia"
    ? "#ffffff"
    : "rgba(0,0,0,0.92)",
        ...styles[variant],
      }}
    >
      <span>{left}</span>

      {right ? (
        <span
          style={{
            paddingLeft: exporting && compact ? 8 : 10,
            borderLeft: "1px solid rgba(0,0,0,0.22)",
            fontFamily:
              "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
            letterSpacing: 0.2,
            textTransform: "none",

            fontSize:
              exporting && compact
                ? 13
                : exporting
                  ? 15
                  : 12,
          }}
        >
          {right}
        </span>
      ) : null}
    </span>
  )
}

function PosBadge({
  pos,
  exporting = false,
}: {
  pos: number
  exporting?: boolean
}) {
  const base: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: 34,
    height: 28,
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.12)",
    background: "rgba(0,0,0,0.22)",
    fontSize: exporting ? 18 : 16,
    lineHeight: 1,
    userSelect: "none",
  }

  if (pos === 1) {
    return (
      <span
        title="P1"
        style={{
          ...base,
          borderColor: "rgba(255,215,0,0.40)",
          boxShadow: "0 0 22px rgba(255,215,0,0.16)",
        }}
      >
        🥇
      </span>
    )
  }

  if (pos === 2) {
    return (
      <span
        title="P2"
        style={{
          ...base,
          borderColor: "rgba(220,220,220,0.30)",
          boxShadow: "0 0 18px rgba(220,220,220,0.10)",
        }}
      >
        🥈
      </span>
    )
  }

  if (pos === 3) {
    return (
      <span
        title="P3"
        style={{
          ...base,
          borderColor: "rgba(205,127,50,0.35)",
          boxShadow: "0 0 18px rgba(205,127,50,0.12)",
        }}
      >
        🥉
      </span>
    )
  }

  return (
    <span
      title={`P${pos}`}
      style={{
        ...base,
        borderColor: exporting ? "rgba(255,255,255,0.65)" : undefined,
        fontSize: exporting ? 15 : 12,
        fontWeight: 900,
        fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
        opacity: 0.9,
      }}
    >
      {pos}
    </span>
  )
}

function rowStyleForPos(pos: number, fallback: string): React.CSSProperties {
  if (pos === 1) {
    return {
      background:
        "linear-gradient(90deg, rgba(255,215,0,0.11) 0%, rgba(255,215,0,0.05) 28%, rgba(255,255,255,0.02) 70%)",
    }
  }
  if (pos === 2) {
    return {
      background:
        "linear-gradient(90deg, rgba(220,220,220,0.10) 0%, rgba(220,220,220,0.04) 28%, rgba(255,255,255,0.02) 70%)",
    }
  }
  if (pos === 3) {
    return {
      background:
        "linear-gradient(90deg, rgba(205,127,50,0.12) 0%, rgba(205,127,50,0.05) 28%, rgba(255,255,255,0.02) 70%)",
    }
  }
  return { background: fallback }
}

function renderTempoCell(tempo: string, exporting = false, compact = false) {
  const t = (tempo || "").trim()
  const upper = t.toUpperCase()

  if (!t || t === "-") return "-"
  
  if (upper === "RED FLAG") {
    return (
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          padding: exporting ? "8px 14px" : "6px 11px",
          borderRadius: 12,
          background: "linear-gradient(180deg, #87263f, #571426)",
          border: "1px solid #b94b68",
          boxShadow: "0 0 15px rgba(135,38,63,0.35)",
          color: "#ffffff",
          fontWeight: 900,
          fontSize: exporting ? 13 : 11,
          letterSpacing: 0.6,
          whiteSpace: "nowrap",
        }}
      >
        RED FLAG
      </span>
    )
  }


  if (
  upper === "NC" ||
  upper === "DNF" ||
  upper === "DNF-I" ||
  upper === "DNFV"
) {
  return <Pill left="NC" variant="teal" exporting={exporting} compact={compact} />
}

  if (upper === "BOX") {
    return <Pill left="BOX" variant="fuchsia" exporting={exporting} compact={compact} />
  }

  if (/^\d+giro$/i.test(t) || upper === "DOPPIATO") {
    return <Pill left="DOPPIATO" variant="orange" exporting={exporting} compact={compact} />
  }

  if (upper === "DSQ") {
    return <Pill left="DSQ" variant="dsq" exporting={exporting} compact={compact} />
  }

  if (upper === "ASS-I") {
  return <Pill left="A" variant="absenceRed" exporting={exporting} compact={compact} />
}

if (upper === "ASS-G") {
  return <Pill left="A" variant="orange" exporting={exporting} compact={compact} />
}

if (upper === "DNP") {
  return <Pill left="A" variant="absenceRed" exporting={exporting} compact={compact} />
}

  return (
    <span
      style={{
        fontSize: exporting ? 18 : 15,
      }}
    >
      {t}
    </span>
  )
}

function renderTableStyleStatusBadge(value: string) {
  const t = (value || "").trim()
  const upper = t.toUpperCase()

  if (!t || t === "-") return null

  if (
  upper === "NC" ||
  upper === "DNF" ||
  upper === "DNF-I" ||
  upper === "DNFV"
) {
  return <Pill left="NC" variant="teal" />
}
  if (upper === "BOX") return <Pill left="BOX" variant="fuchsia" />
  if (upper === "DSQ") return <Pill left="DSQ" variant="dsq" />
  if (upper === "ASS-I") return <Pill left="A" variant="absenceRed" />
if (upper === "ASS-G") return <Pill left="A" variant="orange" />
if (upper === "DNP") return <Pill left="A" variant="absenceRed" />
  if (/^\d+GIRO$/i.test(upper) || upper === "DOPPIATO") {
    return <Pill left="DOPPIATO" variant="orange" />
  }

  return null
}

function RaceResultStars({
  pp,
  gv,
  exporting = false,
}: {
  pp: boolean
  gv: boolean
  exporting?: boolean
}) {
  if (!pp && !gv) return null

  return (
    <span
  style={{
    position: "absolute",
    top: exporting ? -6 : -5,
    right:
      pp && gv
        ? (exporting ? -14 : -12)
        : (exporting ? -9 : -7),
    display: "flex",
    gap: 1,
    fontSize: exporting ? 10 : 9,
    lineHeight: 1,
  }}
>
      {pp && (
        <span
          style={{
            color: "#ffd700",
            textShadow: "0 0 6px rgba(255,215,0,0.45)",
          }}
        >
          ★
        </span>
      )}

      {gv && (
        <span
          style={{
            color: "#b67cff",
            textShadow: "0 0 6px rgba(160,90,255,0.45)",
          }}
        >
          ★
        </span>
      )}
    </span>
  )
}

function RaceResultPositionBadge({
  value,
  exporting = false,
}: {
  value: string
  exporting?: boolean
}) {
  const numeric = Number(value.replace("°", ""))
  const isP1 = numeric === 1
  const isP2 = numeric === 2
  const isP3 = numeric === 3
  const isPodium = isP1 || isP2 || isP3

  const podiumBg = isP1
    ? "linear-gradient(180deg, rgba(255,215,0,1), rgba(255,200,0,0.95))"
    : isP2
      ? "linear-gradient(180deg, rgba(220,220,220,0.96), rgba(185,185,185,0.96))"
      : "linear-gradient(180deg, rgba(205,127,50,0.96), rgba(168,102,38,0.96))"

  const podiumBorder = isP1
    ? "1px solid rgba(255,215,0,0.55)"
    : isP2
      ? "1px solid rgba(220,220,220,0.42)"
      : "1px solid rgba(205,127,50,0.45)"

  const podiumGlow = isP1
    ? "0 0 18px rgba(255,215,0,0.35)"
    : isP2
      ? "0 0 14px rgba(220,220,220,0.22)"
      : "0 0 14px rgba(205,127,50,0.22)"

  if (isPodium) {
    return (
      <span
        style={{
          position: "relative",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          minWidth: exporting ? 30 : 26,
          height: exporting ? 20 : 18,
          padding: exporting ? "0 8px" : "0 7px",
          borderRadius: 999,
          background: podiumBg,
          border: podiumBorder,
          boxShadow: podiumGlow,
          color: "rgba(0,0,0,0.95)",
          fontWeight: 900,
          fontSize: exporting ? 12 : 11,
          lineHeight: 1,
          transform: "translateY(-1px)",
          whiteSpace: "nowrap",
        }}
      >
        <span>{value}</span>
      </span>
    )
  }

  return (
    <span
      style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        minWidth: exporting ? 34 : 30,
        height: exporting ? 20 : 18,
        padding: exporting ? "0 8px" : "0 7px",
        borderRadius: 999,
        border: "1px solid rgba(255,255,255,0.22)",
        background: "transparent",
        boxShadow: "none",
        color: exporting ? "#ffffff" : "#ecfff5",
        fontWeight: 900,
        fontSize: exporting ? 16 : 14,
        fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
        letterSpacing: 0.1,
        textShadow: exporting
          ? "0 0 8px rgba(255,255,255,0.10)"
          : "0 0 8px rgba(64,224,208,0.12)",
        whiteSpace: "nowrap",
      }}
    >
      <span>{value}</span>
    </span>
  )
}

function RaceResultChip({
  position,
  status,
  pp,
  gv,
  exporting = false,
}: {
  position?: number | null
  status?: ChampionshipCellStatus | "DOPPIATO" | null
  pp?: boolean
  gv?: boolean
  exporting?: boolean
}) {
  const hasPp = !!pp
  const hasGv = !!gv

  if (status === "NC") {
  return <Pill left="NC" variant="teal" exporting={exporting} />
}

if (status === "DNF" || status === "DNF-I" || status === "DNFV") {
  return <Pill left="NC" variant="teal" exporting={exporting} />
}

  if (status === "BOX") {
  return <Pill left="BOX" variant="fuchsia" exporting={exporting} />
}

  if (status === "DSQ") {
  return <Pill left="DSQ" variant="dsq" exporting={exporting} />
}

  if (status === "ASS-I") {
  return <Pill left="A" variant="absenceRed" exporting={exporting} />
}

if (status === "ASS-G") {
  return <Pill left="A" variant="orange" exporting={exporting} />
}

if (status === "DNP") {
  return <Pill left="A" variant="absenceRed" exporting={exporting} />
}

  if (status === "DOPPIATO") {
  return <Pill left="DOPPIATO" variant="orange" exporting={exporting} />
}

  if (position && position > 0) {
  return (
    <span style={{ position: "relative", display: "inline-flex" }}>
      <RaceResultPositionBadge value={`${position}°`} exporting={exporting} />
      <RaceResultStars pp={hasPp} gv={hasGv} exporting={exporting} />
    </span>
  )
}

  return (
  <span
    style={{
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      minWidth: exporting ? 34 : 30,
      height: exporting ? 20 : 18,
      padding: exporting ? "0 8px" : "0 7px",
      borderRadius: 999,
      border: "1px solid rgba(255,255,255,0.12)",
      background: "rgba(255,255,255,0.04)",
      color: "rgba(255,255,255,0.48)",
      fontWeight: exporting ? 800 : 700,
      fontSize: exporting ? 12 : 11,
      lineHeight: exporting ? "12px" : "11px",
      fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial",
      whiteSpace: "nowrap",
      flexShrink: 0,
    }}
  >
    -
  </span>
)
}

function LegendBare() {
  return (
    <div
      style={{
        display: "flex",
        gap: 10,
        flexWrap: "wrap",
        alignItems: "center",
      }}
    >
      <span
        style={{
          fontSize: 12,
          opacity: 0.85,
          fontWeight: 900,
          letterSpacing: 0.4,
          textTransform: "uppercase",
        }}
      >
        Legenda
      </span>

      <Pill left="POLE" variant="gold" />
<Pill left="BEST LAP" variant="violet" />
<Pill left="DOPPIATO" variant="orange" />
<Pill left="A" variant="absenceRed" />
<Pill left="A" variant="orange" />
<Pill left="NC" variant="teal" />
<Pill left="BOX" variant="fuchsia" />
<Pill left="DSQ" variant="dsq" />

      <span
  style={{
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    marginLeft: 8,
    fontSize: 16, // 👈 solo testo
    fontWeight: 800,
    opacity: 0.9,
  }}
>
  <span
    style={{
      fontSize: 34, // 👈 SOLO freccia
      color: "#22c55e",
      fontWeight: 900,
      textShadow: "0 0 8px rgba(34,197,94,0.45)",
      lineHeight: 1,
    }}
  >
    ▲
  </span>
  Promosso
</span>

      <span
  style={{
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    fontSize: 16, // 👈 SOLO testo
    fontWeight: 800,
    opacity: 0.9,
  }}
>
  <span
    style={{
      fontSize: 34, // 👈 QUI la grandezza freccia
      color: "#ef4444",
      fontWeight: 900,
      textShadow: "0 0 8px rgba(239,68,68,0.45)",
      lineHeight: 1,
    }}
  >
    ▼
  </span>
  Retrocesso
</span>
    </div>
  )
}

function AppHeader({
  mainTitle = "UNION RACE TOOL",
  sideLabel = "Circuito UNION",
  subtitle = "UNION Timing Assistant",
  pngExport = false,
}: {
  mainTitle?: string
  sideLabel?: string
  subtitle?: string
  pngExport?: boolean
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 16,
        flexWrap: "wrap",
        marginBottom: 10,
        padding: 12,
        borderRadius: 22,
        border: "1px solid rgba(255,255,255,0.10)",
        background: "linear-gradient(180deg, rgba(255,255,255,0.06), rgba(255,255,255,0.03))",
        boxShadow: "0 14px 60px rgba(0,0,0,0.45)",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background:
            "radial-gradient(900px 220px at 10% 10%, rgba(255,215,0,0.18), transparent 60%)," +
            "radial-gradient(700px 220px at 90% 0%, rgba(160,90,255,0.18), transparent 55%)",
          opacity: 0.9,
        }}
      />

      {pngExport && (
  <img
    src="/union-logo.png"
    alt="UNION"
    style={{
      position: "relative",
      display: "block",
      width: 140,
      height: 140,
      objectFit: "contain",
      flexShrink: 0,
    }}
  />
)}
      
      <div style={{ position: "relative", minWidth: 0, flex: 1 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            flexWrap: "nowrap",
            whiteSpace: "nowrap",
            minWidth: 0,
          }}
        >
          <div
            style={{
              fontSize: 34,
              fontWeight: 900,
              letterSpacing: 0.4,
              textTransform: "uppercase",
              lineHeight: 1.05,
              textShadow: "0 0 18px rgba(255,215,0,0.22)",
              whiteSpace: "nowrap",
              flexShrink: 1,
              minWidth: 0,
            }}
          >
            {mainTitle.includes(" | ") ? (
  <>
    <span>{mainTitle.split(" | ")[0]}</span>

    <span
  style={{
    display: "inline-block",
    width: pngExport ? 2 : 1,
    height: 38,
    margin: "0 16px",
    borderRadius: 999,
    background:
      "linear-gradient(180deg, rgba(255,215,0,0.15) 0%, rgba(255,215,0,1) 25%, rgba(255,255,255,0.95) 50%, rgba(160,90,255,0.9) 75%, rgba(160,90,255,0.10) 100%)",
    boxShadow:
      pngExport
  ? "0 0 4px rgba(255,255,255,1), 0 0 10px rgba(255,215,0,1), 0 0 22px rgba(255,215,0,0.95), 0 0 32px rgba(160,90,255,0.80)"
  : "0 0 5px rgba(255,215,0,0.75), 0 0 12px rgba(255,215,0,0.35), 0 0 18px rgba(160,90,255,0.28)",
    transform: "skewX(-14deg)",
    verticalAlign: "middle",
  }}
/>

    <span>{mainTitle.split(" | ")[1]}</span>
  </>
) : (
  mainTitle
)}
          </div>

          <span
  className="app-header-side-label"
  style={{
    fontSize: pngExport ? 18 : 14,
    fontWeight: pngExport ? 800 : undefined,
    padding: pngExport
      ? "8px 14px"
      : sideLabel === "ELENCO PILOTI"
        ? "5px 12px 6px"
        : "6px 10px",
    borderRadius: 999,
    border: "1px solid rgba(255,255,255,0.14)",
    background: "rgba(255,255,255,0.06)",
    opacity: 0.95,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    whiteSpace: "nowrap",
    flexShrink: 0,
    marginLeft: sideLabel === "ELENCO PILOTI" ? 6 : 0,
    display: "inline-flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    lineHeight: 1.05,
  }}
>
  {sideLabel === "ELENCO PILOTI" ? (
    <>
      <span style={{ fontSize: 13, fontWeight: 800 }}>
        ELENCO PILOTI
      </span>

      <span
  className="alphabetical-hint"
  style={{
    marginTop: 3,
    fontSize: 8,
    fontWeight: 600,
          letterSpacing: 0.45,
          opacity: 0.62,
          textTransform: "none",
        }}
      >
        in ordine alfabetico
      </span>
    </>
    ) : sideLabel.includes("<gold>/</gold>") ? (
    <span>
      {sideLabel.split("<gold>/</gold>")[0]}
      <span
  style={{
    color: "#FFD700",
    padding: "0 10px",
    fontWeight: 900,
    fontSize: "1.15em",
    textShadow:
      "0 0 4px rgba(255,215,0,1), " +
      "0 0 10px rgba(255,215,0,0.95), " +
      "0 0 20px rgba(255,215,0,0.75), " +
      "0 0 32px rgba(255,215,0,0.45)",
  }}
>
  /
</span>
      {sideLabel.split("<gold>/</gold>")[1]}
    </span>
  ) : (
    sideLabel
  )}
</span>
        </div>

        <div
  style={{
    marginTop: 5,
    fontSize: pngExport ? 18 : 13,
    lineHeight: pngExport ? "20px" : undefined,
    height: pngExport ? 20 : undefined,
    opacity: 0.9,
    whiteSpace: "nowrap",
    display: "flex",
    alignItems: "center",
    gap: 8,
  }}
>
  <span>{subtitle}</span>

  {pngExport && (
    <>
      <span
        style={{
          opacity: 0.45,
          fontWeight: 400,
        }}
      >
        |
      </span>

      <span
        style={{
          opacity: 0.72,
          fontSize: 15,
        }}
      >
        Powered by
      </span>

      <span
        style={{
          fontSize: 18,
          fontWeight: 700,
          fontStyle: "italic",
          letterSpacing: 0.5,
          color: "#ffffff",
          textShadow: "0 0 10px rgba(255,255,255,0.28)",
        }}
      >
        Albixximo
      </span>
    </>
  )}
</div>

        <div
          style={{
            marginTop: 8,
            height: 7,
            borderRadius: 999,
            background:
              "linear-gradient(90deg, rgba(255,215,0,0.0) 0%, rgba(255,215,0,0.35) 18%, rgba(255,255,255,0.14) 50%, rgba(160,90,255,0.30) 82%, rgba(160,90,255,0.0) 100%)",
            boxShadow: "0 0 18px rgba(255,215,0,0.14)",
            opacity: 0.9,
          }}
        />
      </div>

      <a
  className="apex-header-logo"
  href="/logoapex.png"
  target="_blank"
  rel="noreferrer"
  title="APEX Logo"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          textDecoration: "none",
          flexShrink: 0,
        }}
      >
        <img
  src="/logoapex.png"
  alt="APEX"
          style={{
            height: 110,
            width: "auto",
            opacity: 0.98,
            filter:
              "drop-shadow(0 0 18px rgba(255,215,0,0.55)) drop-shadow(0 0 40px rgba(255,215,0,0.25))",
          }}
        />
      </a>
    </div>
  )
}

function SummaryStrip({
  winner,
  bestQuali,
  bestRaceLap,
  unionMeta,
  showMeta,
  showLobby,
  exporting = false,
}: {
  winner: string
  bestQuali: string
  bestRaceLap: string
  unionMeta: UnionMeta
  showMeta: boolean
  showLobby: boolean
  exporting?: boolean
}) {
  return (
    <div
      style={{
        padding: "16px 18px",
        borderRadius: 20,
        border: "1px solid rgba(255,255,255,0.12)",
        background: "rgba(255,255,255,0.05)",
        boxShadow: "0 10px 40px rgba(0,0,0,0.35)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center" }}>
          
          <HeaderBadge label="WINNER" value={winner} variant="silver" exporting={exporting} />

          <Separator exporting={exporting} />

          <HeaderBadge label="POLE (QUALIFICA)" value={bestQuali} variant="gold" exporting={exporting} />

          <Separator exporting={exporting} />

          <HeaderBadge label="BEST LAP (GARA)" value={bestRaceLap} variant="violet" exporting={exporting} />

          {showMeta && (
            <>
              <Separator exporting={exporting} />
              <HeaderBadge label="RANK" value={unionMeta.lega} variant="gold" exporting={exporting} />
            </>
          )}

          {showMeta && (
            <>
              <Separator exporting={exporting} />
              <HeaderBadge label="GARA" value={unionMeta.gara} variant="violet" exporting={exporting} />
            </>
          )}

          {showLobby && (
            <>
              <Separator exporting={exporting} />
              <HeaderBadge label="LOBBY" value={unionMeta.lobby} variant="gold" exporting={exporting} />
            </>
          )}

        </div>
      </div>
    </div>
  )
}

function renderPrtPointsCell({
  row,
  bestRaceLap,
  exporting = false,
}: {
  row: DisplayRow
  bestRaceLap: string
  exporting?: boolean
}) {
  const rawTempo = tempoLikeGt7(row).trim().toUpperCase()

  const isBox = rawTempo === "BOX"
const isNc =
  rawTempo === "NC" ||
  rawTempo === "DNF" ||
  rawTempo === "DNF-I" ||
  rawTempo === "DNFV"
const isDnp =
  rawTempo === "DNP" ||
  rawTempo === "ASS-I" ||
  rawTempo === "ASS-G"
const isDsqRow = (row.tempoTotaleGara || "").trim().toUpperCase() === "DSQ"

const isZeroPointsStatus = isBox || isNc || isDnp || isDsqRow

  const isPole = (row.pole || "").trim().toUpperCase() === "POLE"
  const bestLapTime = (bestRaceLap.split("  ").pop() || "").trim()
  const isBestLap = !!bestLapTime && (row.migliorGiroGara || "").trim() === bestLapTime

  const bonusPoints = (isPole ? 1 : 0) + (isBestLap ? 1 : 0)

  let pointsValue = 0

  if (isZeroPointsStatus) {
    pointsValue = 0
} else {
    pointsValue = getPointsForUnionRow(row, bestRaceLap)
  }

  const isP1 = row.posGara === 1
  const isP2 = row.posGara === 2
  const isP3 = row.posGara === 3
  const isPodium = isP1 || isP2 || isP3

  const podiumBg = isP1
    ? "linear-gradient(180deg, rgba(255,215,0,1), rgba(255,200,0,0.95))"
    : isP2
      ? "linear-gradient(180deg, rgba(220,220,220,0.96), rgba(185,185,185,0.96))"
      : "linear-gradient(180deg, rgba(205,127,50,0.96), rgba(168,102,38,0.96))"

  const podiumBorder = isP1
    ? "1px solid rgba(255,215,0,0.55)"
    : isP2
      ? "1px solid rgba(220,220,220,0.42)"
      : "1px solid rgba(205,127,50,0.45)"

  const podiumGlow = isP1
    ? "0 0 18px rgba(255,215,0,0.35)"
    : isP2
      ? "0 0 14px rgba(220,220,220,0.22)"
      : "0 0 14px rgba(205,127,50,0.22)"

  const normalPointsColor = exporting ? "#ffffff" : "#ecfff5"

  const title = isZeroPointsStatus
    ? "Punti gara: 0"
    : isNc
      ? "Punti assegnati come DNF involontario"
      : isPole && isBestLap
        ? "Bonus: POLE + BEST LAP"
        : isPole
          ? "Bonus: POLE"
          : isBestLap
            ? "Bonus: BEST LAP"
            : "Punti gara"

  const stars = (isPole || isBestLap) ? (
    <span
      style={{
        position: "absolute",
        top: exporting ? -6 : -5,
        right:
          isPole && isBestLap
            ? (exporting ? -14 : -12)
            : (exporting ? -9 : -7),
        display: "flex",
        gap: 1,
        fontSize: exporting ? 14 : 9,
        lineHeight: 1,
      }}
    >
      {isPole && (
        <span
          style={{
            color: "#ffd700",
            textShadow: "0 0 6px rgba(255,215,0,0.45)",
          }}
        >
          ★
        </span>
      )}

      {isBestLap && (
        <span
          style={{
            color: "#b67cff",
            textShadow: "0 0 6px rgba(160,90,255,0.45)",
          }}
        >
          ★
        </span>
      )}
    </span>
  ) : null

  if (isPodium) {
  return (
    <span
      style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",

        minWidth: exporting ? 44 : 26,
        height: exporting ? 30 : 18,
        padding: exporting ? "0 14px" : "0 7px",

        borderRadius: 999,
        background: podiumBg,
        border: podiumBorder,

        // ✨ GLOW PIÙ PULITO
        boxShadow: exporting
          ? `${podiumGlow}, 0 0 8px rgba(255,215,0,0.18)`
          : podiumGlow,

        // 🎯 COLORE TESTO PIÙ LEGGERO (ANTI-BOLD OTTICO)
        color: exporting
          ? "rgba(20,20,20,0.75)"
          : "rgba(0,0,0,0.95)",

        // ⚖️ PESO BILANCIATO
        fontWeight: exporting ? 700 : 900,

        fontSize: exporting ? 17 : 11,
        lineHeight: 1,
        transform: "translateY(-1px)",

        // ✨ SHADOW SUPER LEGGERA
        textShadow: exporting
          ? "0 0.5px 0.8px rgba(0,0,0,0.25)"
          : "none",
      }}
      title={title}
    >
      <span>{pointsValue}</span>
      {stars}
    </span>
  )
}

  return (
    <span
      title={title}
      style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        minWidth: exporting ? 34 : 30,
        height: exporting ? 20 : 18,
        padding: exporting ? "0 8px" : "0 7px",
        borderRadius: 999,
        border: "1px solid rgba(255,255,255,0.22)",
        background: "transparent",
        boxShadow: "none",
        color: normalPointsColor,
        fontWeight: 900,
        fontSize: exporting ? 17 : 15,
        fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
        letterSpacing: 0.1,
        textShadow: exporting
          ? "0 0 8px rgba(255,255,255,0.10)"
          : "0 0 8px rgba(64,224,208,0.12)",
      }}
    >
      <span>{pointsValue}</span>
      {stars}
    </span>
  )
}

function renderPrtDriverCell({
  row,
  exporting = false,
}: {
  row: DisplayRow
  exporting?: boolean
}) {
  return (
    <span
      style={{
        display: "inline-block",
        fontSize: exporting ? 18 : undefined,
        fontWeight: exporting ? (row.posGara === 1 ? 800 : 700) : undefined,
        letterSpacing: exporting ? "0.04em" : undefined,
        color: exporting ? (row.posGara === 1 ? "#fff6cc" : "#ffffff") : undefined,
        textShadow: exporting
          ? (row.posGara === 1 ? "0 0 10px rgba(255,215,0,0.45)" : "none")
          : undefined,
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis",
        maxWidth: "100%",
      }}
    >
      {row.pilota}
    </span>
  )
}

function renderPrtCarCell({
  row,
  exporting = false,
}: {
  row: DisplayRow
  exporting?: boolean
}) {
  return (
    <span
      style={{
        display: "inline-block",
        fontSize: exporting ? 17 : 15,
        color: "rgba(255,255,255,0.72)",
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis",
        maxWidth: "100%",
      }}
    >
      {row.auto || "-"}
    </span>
  )
}

function NoTimePill({ exporting = false }: { exporting?: boolean }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        padding: exporting ? "7px 13px" : "6px 12px",
        borderRadius: 999,
        border: "1px solid rgba(59,130,246,0.7)",
        background: "transparent",
        color: "rgba(147,197,253,0.95)",
        fontWeight: 800,
        fontSize: exporting ? 13 : 12,
        letterSpacing: 0.5,
        whiteSpace: "nowrap",
      }}
    >
      NO TIME
    </span>
  )
}

function renderPrtQualifyingCell({
  row,
  exporting = false,
}: {
  row: DisplayRow
  exporting?: boolean
}) {
  const quali = String(row.tempoQualifica || "").trim()
  const isPole = (row.pole || "").trim().toUpperCase() === "POLE"

  const distacco = String(row.distaccoDalPrimo || "").toUpperCase()
  const tempo = String(row.tempoTotaleGara || "").toUpperCase()

  const isDnp =
  distacco === "DNP" ||
  tempo === "DNP" ||
  distacco === "ASS-I" ||
  tempo === "ASS-I" ||
  distacco === "ASS-G" ||
  tempo === "ASS-G" ||
  tempo === "DNS" ||
  distacco === "DSQ" ||
  tempo === "DSQ"

  // 👉 DNP: cella vuota
  if (isDnp) {
    return <span />
  }

  // 👉 POLE
  if (isPole) {
    return (
      <Pill
        left="POLE"
        right={quali && quali !== "-" ? quali : "NO TIME"}
        variant="gold"
        exporting={exporting}
      />
    )
  }

  // 👉 NO TIME
  if (!quali || quali === "-") {
    return (
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          padding: exporting ? "7px 13px" : "6px 12px",
          borderRadius: 999,
          border: exporting
  ? "1px solid #93c5fd"
  : "1px solid rgba(59,130,246,0.7)",
background: "transparent",
color: exporting ? "#eff6ff" : "rgba(147,197,253,0.95)",
textShadow: exporting ? "0 0 6px rgba(96,165,250,0.8)" : undefined,
boxShadow: exporting ? "0 0 8px rgba(59,130,246,0.35)" : undefined,
          fontWeight: 800,
          fontSize: exporting ? 13 : 12,
          letterSpacing: 0.5,
          whiteSpace: "nowrap",
        }}
      >
        NO TIME
      </span>
    )
  }

  // 👉 tempo normale
  return (
    <span
      style={{
        fontSize: exporting ? 18 : 15,
      }}
    >
      {quali}
    </span>
  )
}

function renderPrtBestLapCell({
  row,
  bestRaceLap,
  exporting = false,
}: {
  row: DisplayRow
  bestRaceLap: string
  exporting?: boolean
}) {
    const raceResult = tempoLikeGt7(row).trim().toUpperCase()

  if (
    raceResult === "DSQ" ||
    (row.tempoTotaleGara || "").trim().toUpperCase() === "DSQ" ||
    (row.distaccoDalPrimo || "").trim().toUpperCase() === "DSQ"
  ) {
    return "-"
  }
  if ((bestRaceLap || "").trim().toUpperCase() === "NO TIME") {
  const tempo = tempoLikeGt7(row).trim().toUpperCase()

  if (
  tempo === "DNP" ||
  tempo === "ASS-I" ||
  tempo === "ASS-G"
) {
  return "-"
}

  return <Pill left="NO TIME" variant="orange" exporting={exporting} />
}
  const bestLapTime = (bestRaceLap.split("  ").pop() || "").trim()
  const isBestLap =
    !!bestLapTime && (row.migliorGiroGara || "").trim() === bestLapTime

  if (isBestLap && row.migliorGiroGara) {
    return (
      <Pill
        left="BEST LAP"
        right={row.migliorGiroGara}
        variant="violet"
        exporting={exporting}
      />
    )
  }

  return (
    <span
      style={{
        fontSize: exporting ? 18 : 15,
      }}
    >
      {row.migliorGiroGara || "-"}
    </span>
  )
}

function renderPrtMetaCell({
  type,
  value,
  exporting = false,
}: {
  type: "gara" | "lega" | "lobby"
  value: string
  exporting?: boolean
}) {
  const cleanValue = String(value || "").trim()

  if (type === "gara" && cleanValue === "-") {
    return (
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          minWidth: exporting ? 34 : 28,
          height: exporting ? 28 : 24,
          padding: exporting ? "0 10px" : "0 8px",
          borderRadius: 999,
          background: "rgba(255,165,0,0.16)",
          border: "1px solid rgba(255,165,0,0.32)",
          boxShadow: "0 0 10px rgba(255,165,0,0.12)",
          color: "#fff3e0",
          fontWeight: 900,
          lineHeight: 1,
        }}
      >
        -
      </span>
    )
  }

  return cleanValue || "-"
}



function renderPrtPenaltyCell({
  row,
  penalties,
  dgMeasureTypes,
  dgSpecialMeasures,
    doubleAbsenceWarning = false,
  exportPenaltyTimeTextStyle,
  exporting = false,
}: {
  row: DisplayRow
  penalties: PenaltyMap
  dgMeasureTypes: Record<string, DgMeasureType>
  dgSpecialMeasures: DgSpecialMeasureMap
    doubleAbsenceWarning?: boolean
  exportPenaltyTimeTextStyle: React.CSSProperties
  exporting?: boolean
}) {
  const key = getPrtRowStableKey(row.sourcePosGara)
  const penaltySeconds = penalties[key] || 0
  const dgMeasureType = dgMeasureTypes[key] || "NONE"
  const specialMeasure = dgSpecialMeasures[key]

  const specialMeasureLabel =
  specialMeasure === "NEXT_RACE_DSQ"
    ? "SQUALIFICA DALLA PROSSIMA GARA"
    : specialMeasure === "NEXT_RACE_GRID_MINUS_5"
      ? "-5 POSIZIONI IN GRIGLIA PROSSIMA GARA"
      : specialMeasure === "NEXT_QUALIFYING_DSQ"
        ? "SQUALIFICA DALLA PROSSIMA QUALIFICA"
                : specialMeasure === "CURRENT_RACE_DSQ"
          ? "SQUALIFICA DALLA GARA"
          : specialMeasure === "UNAUTHORIZED_STICKERS"
            ? "UTILIZZO ADESIVI NON AUTORIZZATI"
            : ""

  const isDsqRow =
    (row.tempoTotaleGara || "").trim().toUpperCase() === "DSQ"

  const isRecoveredDsqRow = row.sourcePosGara >= 9000

  if (
  (isDsqRow || isRecoveredDsqRow) &&
  dgMeasureType === "NONE"
) {
  return <Pill left="DSQ" variant="dsq" />
}

  if (dgMeasureType === "INFONDATO") {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: "100%",
        }}
      >
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            height: 26,
            padding: "0 16px",
            borderRadius: 999,
            background: "rgba(220,53,69,0.98)",
            border: "1px solid rgba(255,90,105,0.85)",
            boxShadow: "0 0 14px rgba(220,53,69,0.30)",
            color: "#ffffff",
            fontSize: 11.5,
            fontWeight: 950,
            letterSpacing: 0.25,
            lineHeight: 1,
            whiteSpace: "nowrap",
          }}
        >
          RECLAMO INFONDATO
        </span>
      </div>
    )
  }

  const hasPenalty =
    (dgMeasureType === "P" ||
      dgMeasureType === "S" ||
      dgMeasureType === "P_S") &&
    penaltySeconds > 0

  const hasSpecialMeasure =
    (dgMeasureType === "S" || dgMeasureType === "P_S") &&
    !!specialMeasureLabel

  if (!hasPenalty && !hasSpecialMeasure && !doubleAbsenceWarning) {
  return "-"
}

  const penaltyElement = hasPenalty ? (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "88px 1fr 88px",
        alignItems: "center",
        width: "100%",
      }}
    >
      <div />

      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          justifySelf: "center",
          width: 38,
          height: 26,
          borderRadius: 999,
          background:
            dgMeasureType === "S"
              ? "rgba(105,105,255,0.98)"
              : "rgba(220,53,69,0.98)",
          border:
            dgMeasureType === "S"
              ? "1px solid rgba(155,165,255,0.90)"
              : "1px solid rgba(255,90,105,0.85)",
          boxShadow:
            dgMeasureType === "S"
              ? "0 0 14px rgba(105,120,255,0.38)"
              : "0 0 13px rgba(220,53,69,0.30)",
          color: "#ffffff",
          fontSize: 13,
          fontWeight: 950,
          lineHeight: 1,
          flexShrink: 0,
        }}
      >
        {dgMeasureType === "S" ? "S" : "P"}
      </span>

      <div
        style={{
          ...exportPenaltyTimeTextStyle,
          justifySelf: "end",
          color:
            dgMeasureType === "S"
              ? "rgba(105,105,255,0.98)"
              : "rgba(220,53,69,0.98)",
        }}
      >
        {formatPenaltyDisplay(penaltySeconds)}
      </div>
    </div>
  ) : null

  const specialMeasureElement = hasSpecialMeasure ? (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "88px 1fr 88px",
        alignItems: "center",
        width: "100%",
        color: "rgba(105,105,255,0.98)",
      }}
    >
      <div />

      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          justifySelf: "center",
          width: 38,
          height: 26,
          borderRadius: 999,
          background: "rgba(105,105,255,0.98)",
          border: "1px solid rgba(155,165,255,0.90)",
          boxShadow: "0 0 14px rgba(105,120,255,0.38)",
          color: "#ffffff",
          fontSize: 13,
          fontWeight: 950,
          lineHeight: 1,
          flexShrink: 0,
        }}
      >
        S
      </span>

      <span
        style={{
          justifySelf: "end",
          width: 190,
          marginRight: -51,
          fontSize: exporting ? 16 : 12,
          fontWeight: 950,
          letterSpacing: 0.3,
          lineHeight: 1.4,
          whiteSpace: "nowrap",
          textAlign: "center",
        }}
      >
        {specialMeasure === "NEXT_RACE_DSQ" ? (
  <>
    SQUALIFICA
    <br />
    PROSSIMA GARA
  </>
) : specialMeasure === "NEXT_QUALIFYING_DSQ" ? (
  <>
    SQUALIFICA
    <br />
    PROSSIMA QUALIFICA
  </>
) : specialMeasure === "CURRENT_RACE_DSQ" ? (
  <>
    SQUALIFICA
    <br />
    DALLA GARA
  </>
) : specialMeasure === "UNAUTHORIZED_STICKERS" ? (
  <>
    UTILIZZO ADESIVI
    <br />
    NON AUTORIZZATI
  </>
) : (
  <>
    -5 POSIZIONI IN GRIGLIA
    <br />
    PROSSIMA GARA
  </>
)}
      </span>
    </div>
  ) : null

  const doubleAbsenceElement = doubleAbsenceWarning ? (
  <div
    style={{
      display: "grid",
      gridTemplateColumns: "88px 1fr 88px",
      alignItems: "center",
      width: "100%",
    }}
  >
    <div />

    <span
      style={{
        justifySelf: "center",
        alignSelf: "center",
        color: "#facc15",
        fontSize: exporting ? 28 : 25,
        fontWeight: 950,
        lineHeight: 1,
      }}
    >
      ⚠
    </span>

    <div
      style={{
        justifySelf: "end",
        width: 190,
        marginRight: -51,
        textAlign: "center",
        color: "#ff2020",
        fontSize: exporting ? 16 : 12,
        fontWeight: 950,
        lineHeight: 1.4,
        whiteSpace: "nowrap",
      }}
    >
      <div>ESCLUSIONE DAL ROUND</div>
      <div>PER DOPPIA ASSENZA</div>
    </div>
  </div>
) : null
  
  if (hasPenalty && hasSpecialMeasure && !doubleAbsenceWarning) {
  return (
    <div
      style={{
        position: "relative",
        display: "grid",
        gridTemplateColumns: "88px 1fr 88px",
        alignItems: "center",
        width: "100%",
        height: 32,
      }}
    >
      {/* P allineata alle altre penalità */}
      <span
        style={{
          gridColumn: 2,
          justifySelf: "center",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: 38,
          height: 26,
          borderRadius: 999,
          background: "rgba(220,53,69,0.98)",
          border: "1px solid rgba(255,90,105,0.85)",
          boxShadow: "0 0 13px rgba(220,53,69,0.30)",
          color: "#ffffff",
          fontSize: 13,
          fontWeight: 950,
          lineHeight: 1,
        }}
      >
        P
      </span>

      {/* Secondi a destra della P */}
      <span
        style={{
          position: "absolute",
          left: "calc(50% + 27px)",
          ...exportPenaltyTimeTextStyle,
          color: "rgba(220,53,69,0.98)",
          whiteSpace: "nowrap",
        }}
      >
        {formatPenaltyDisplay(penaltySeconds)}
      </span>

      {/* S e descrizione più a destra */}
      <div
        style={{
          position: "absolute",
          left: "calc(50% + 132px)",
          display: "flex",
          alignItems: "center",
          gap: 8,
          whiteSpace: "nowrap",
        }}
      >
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: 38,
            height: 26,
            borderRadius: 999,
            background: "rgba(105,105,255,0.98)",
            border: "1px solid rgba(155,165,255,0.90)",
            boxShadow: "0 0 14px rgba(105,120,255,0.38)",
            color: "#ffffff",
            fontSize: 13,
            fontWeight: 950,
            lineHeight: 1,
            flexShrink: 0,
          }}
        >
          S
        </span>

        <span
          style={{
            color: "rgba(105,105,255,0.98)",
fontSize: exporting ? 16 : 12,
fontWeight: 950,
letterSpacing: 0.3,
lineHeight: 1.4,
textAlign: "center",
whiteSpace: "nowrap",
          }}
        >
          {specialMeasure === "NEXT_RACE_DSQ" ? (
            <>
              SQUALIFICA
              <br />
              PROSSIMA GARA
            </>
          ) : specialMeasure === "NEXT_QUALIFYING_DSQ" ? (
            <>
              SQUALIFICA
              <br />
              PROSSIMA QUALIFICA
            </>
                    ) : specialMeasure === "CURRENT_RACE_DSQ" ? (
            <>
              SQUALIFICA
              <br />
              DALLA GARA
            </>
          ) : specialMeasure === "UNAUTHORIZED_STICKERS" ? (
            <>
              UTILIZZO ADESIVI
              <br />
              NON AUTORIZZATI
            </>
          ) : (
            <>
              -5 POSIZIONI IN GRIGLIA
              <br />
              PROSSIMA GARA
            </>
          )}
        </span>
      </div>
    </div>
  )
}

return (
  <div
    style={{
      display: "grid",
      gap: 0,
      width: "100%",
    }}
  >
    {doubleAbsenceWarning ? (
      doubleAbsenceElement
    ) : (
      <>
        {penaltyElement}
        {specialMeasureElement}
      </>
    )}
  </div>
)
}



const PRT_TABLE_STYLES = {
  wrapper: {
    borderRadius: 16,
    border: "1px solid rgba(255,255,255,0.10)",
    background: "rgba(0,0,0,0.22)",
    overflow: "hidden",
  },
  wrapperExport: {
    borderRadius: 20,
    boxShadow: "0 12px 40px rgba(0,0,0,0.28)",
  },
  headBar: {
    padding: "12px 14px",
    borderBottom: "1px solid rgba(255,255,255,0.10)",
    display: "flex",
    justifyContent: "space-between",
    gap: 12,
    flexWrap: "wrap" as const,
    alignItems: "center",
    background:
      "linear-gradient(180deg, rgba(255,255,255,0.05), rgba(255,255,255,0.02))",
  },
  headBarExport: {
    padding: "10px 14px",
  },
  title: {
    fontWeight: 900,
    fontSize: 16,
    letterSpacing: 0.3,
  },
  titleExport: {
    fontSize: 18,
  },
  counter: {
    padding: "8px 12px",
    borderRadius: 999,
    border: "1px solid rgba(255,255,255,0.12)",
    background: "rgba(255,255,255,0.05)",
    fontSize: 11,
    fontWeight: 900,
    letterSpacing: 0.5,
    textTransform: "uppercase" as const,
    opacity: 0.9,
    whiteSpace: "nowrap" as const,
  },
  counterExport: {
    padding: "7px 12px",
    fontSize: 12,
  },
  table: {
    width: "100%",
    minWidth: 1500,
    borderCollapse: "collapse" as const,
    tableLayout: "fixed" as const,
  },
  tableExport: {
    minWidth: 1540,
  },
  thead: {
    background: "rgba(10,12,18,0.96)",
  },
  theadLive: {
    position: "sticky" as const,
    top: 0,
    zIndex: 2,
    backdropFilter: "blur(10px)",
  },
  thBase: {
    opacity: 0.82,
    whiteSpace: "nowrap" as const,
    fontWeight: 800,
    letterSpacing: 0.2,
  },
  columns: {
    pos: { width: 58, minWidth: 58 },
    pilota: { width: 220, minWidth: 220 },
    auto: { width: 220, minWidth: 220 },
    quali: { width: 185, minWidth: 185 },
    tempi: { width: 170, minWidth: 170 },
    penaltyLive: { width: 320, minWidth: 320 },
    penaltyExport: { width: 430, minWidth: 430 },
    bestLap: { width: 240, minWidth: 240 },
    punti: { width: 95, minWidth: 95 },
    puntiExport: { width: 110, minWidth: 110 },
    gara: { width: 84, minWidth: 84 },
    lega: { width: 110, minWidth: 110 },
    lobby: { width: 95, minWidth: 95 },
  },
  thPadding: {
    small: "10px 8px",
    normal: "12px 12px",
    center: "10px 10px",
    pos: "10px 6px",
  },
  thPaddingExport: {
    small: "10px 8px",
    normal: "10px 12px",
    center: "10px 10px",
    pos: "10px 8px",
  },
  thFont: {
    small: 11,
    normal: 12,
  },
  thFontExport: {
    small: 13,
    normal: 14,
  },
} as const

const PRT_ROW_STYLES = {
  fallbackEven: "rgba(255,255,255,0.02)",
  fallbackOdd: "rgba(0,0,0,0.10)",
  dsq: {
    background:
      "linear-gradient(90deg, rgba(212,0,255,0.20) 0%, rgba(212,0,255,0.10) 30%, rgba(255,255,255,0.02) 78%)",
    boxShadow: "inset 3px 0 0 rgba(212,0,255,0.85)",
  },
  posCellLive: {
    padding: "7px 4px",
  },
  posCellExport: {
    padding: "8px 6px",
  },
  driverLive: {
    fontSize: 14,
    fontWeight: 700,
    whiteSpace: "nowrap" as const,
    overflow: "hidden",
    textOverflow: "ellipsis" as const,
  },
  driverExportLeader: {
    fontSize: 18,
    fontWeight: 800,
    letterSpacing: "0.03em",
    color: "#fff6cc",
    textShadow: "0 0 10px rgba(255,215,0,0.45)",
    whiteSpace: "nowrap" as const,
    overflow: "hidden",
    textOverflow: "ellipsis" as const,
  },
  driverExportNormal: {
    fontSize: 18,
    fontWeight: 700,
    letterSpacing: "0.03em",
    color: "#ffffff",
    whiteSpace: "nowrap" as const,
    overflow: "hidden",
    textOverflow: "ellipsis" as const,
  },
  carLive: {
    maxWidth: 150,
  },
  carExport: {
  maxWidth: 220,
},
  qualiLive: {
    whiteSpace: "nowrap" as const,
  },
  qualiExport: {
    whiteSpace: "nowrap" as const,
    fontSize: 17,
  },
  tempoLive: {
    whiteSpace: "nowrap" as const,
    fontSize: 13,
  },
  tempoExport: {
    whiteSpace: "nowrap" as const,
    fontSize: 16,
  },
  penaltyLive: {
    fontSize: 12,
    padding: "7px 6px",
  },
  penaltyExport: {
    fontSize: 16,
    padding: "8px 8px",
  },
  bestLapLive: {
    whiteSpace: "nowrap" as const,
  },
  bestLapExport: {
    whiteSpace: "nowrap" as const,
    fontSize: 17,
  },
  pointsLive: {
    whiteSpace: "nowrap" as const,
    fontSize: 13,
    fontWeight: 900,
  },
  pointsExport: {
    whiteSpace: "nowrap" as const,
    fontSize: 16,
    fontWeight: 900,
  },
} as const

function getPrtTableRowStyle(pos: number, index: number, isDsqRow: boolean): React.CSSProperties {
  if (isDsqRow) return PRT_ROW_STYLES.dsq

  const fallbackBg =
    index % 2 === 0 ? PRT_ROW_STYLES.fallbackEven : PRT_ROW_STYLES.fallbackOdd

  return rowStyleForPos(pos, fallbackBg)
}

function ResultsTable({
  previewRows,
  bestRaceLap,
  unionMeta,
  prtMode,
  unionMode,
    exporting = false,
  hidePoints = false,
  penalties,
    unjustifiedAbsenceCounts = {},
dgMeasureTypes,
dgSpecialMeasures,
forceHideMeta = false,
  tableTitle = "Classifica (output)",
  onAbsenceClick,
  verifiedAbsences,
}: {
  previewRows: DisplayRow[]
  bestRaceLap: string
  unionMeta: UnionMeta
  prtMode: boolean
  unionMode: boolean
    exporting?: boolean
  hidePoints?: boolean
  penalties: PenaltyMap
    unjustifiedAbsenceCounts?: Record<string, number>
dgMeasureTypes: Record<string, DgMeasureType>
dgSpecialMeasures: DgSpecialMeasureMap
forceHideMeta?: boolean
  tableTitle?: string
  onAbsenceClick?: (row: DisplayRow) => void
  verifiedAbsences?: Record<string, boolean>
}) {
  const showMeta = !forceHideMeta && (prtMode || unionMode)
  const showLobby = !forceHideMeta && unionMode

  const exportPenaltyTimeTextStyle: React.CSSProperties = {
    color: "#ff2d2d",
    fontWeight: 900,
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
    fontSize: exporting ? 17 : 14,
    lineHeight: 1,
    whiteSpace: "nowrap",
    textAlign: "right",
  }

  const styles = PRT_TABLE_STYLES
  const currentTableMinWidth = exporting
    ? styles.tableExport.minWidth
    : styles.table.minWidth

  const currentPenaltyColumn = exporting
    ? styles.columns.penaltyExport
    : styles.columns.penaltyLive

  const currentPointsColumn = exporting
    ? styles.columns.puntiExport
    : styles.columns.punti

  const thPad = exporting ? styles.thPaddingExport : styles.thPadding
  const thFont = exporting ? styles.thFontExport : styles.thFont
  const exportStatusPillCount = previewRows.filter((row) => {
  const value = tempoLikeGt7(row).trim().toUpperCase()

  return (
    value === "DNF" ||
    value === "DNF-I" ||
    value === "DNFV" ||
    value === "BOX" ||
    value === "DSQ" ||
    value === "DNP" ||
value === "ASS-I" ||
value === "ASS-G" ||
value === "DOPPIATO" ||
    /^\d+GIRO$/i.test(value)
  )
}).length

const compactStatusPills =
  exporting && (exportStatusPillCount > 2 || previewRows.length >= 14)

  return (
    <div
      style={{
        ...styles.wrapper,
        ...(exporting ? styles.wrapperExport : {}),
      }}
    >
      <div
        style={{
          ...styles.headBar,
          ...(exporting ? styles.headBarExport : {}),
        }}
      >
        <div
          style={{
            ...styles.title,
            ...(exporting ? styles.titleExport : {}),
          }}
        >
          {tableTitle}
        </div>

        <div
          style={{
            ...styles.counter,
            ...(exporting ? styles.counterExport : {}),
          }}
        >
          {exporting ? `Partecipanti: ${previewRows.length}` : `${previewRows.length} partecipanti`}
        </div>
      </div>

      <div style={{ overflowX: "auto", overflowY: "hidden" }}>
        <table
          style={{
            ...styles.table,
            minWidth: currentTableMinWidth,
          }}
        >
          <thead
            style={{
              ...styles.thead,
              ...(exporting ? {} : styles.theadLive),
            }}
          >
            <tr>
              <th
                style={{
                  ...styles.thBase,
                  padding: thPad.pos,
                  textAlign: "center",
                  fontSize: thFont.small,
                  ...styles.columns.pos,
                }}
              >
                Pos
              </th>

              <th
                style={{
                  ...styles.thBase,
                  padding: thPad.normal,
                  textAlign: "left",
                  fontSize: thFont.normal,
                  ...styles.columns.pilota,
                }}
              >
                Pilota
              </th>

              <th
                style={{
                  ...styles.thBase,
                  padding: thPad.normal,
                  textAlign: "left",
                  fontSize: thFont.normal,
                  ...styles.columns.auto,
                }}
              >
                Auto
              </th>

              <th
                style={{
                  ...styles.thBase,
                  padding: thPad.normal,
                  textAlign: "right",
                  fontSize: thFont.normal,
                  ...styles.columns.quali,
                }}
              >
                Qualifica
              </th>

              <th
                style={{
                  ...styles.thBase,
                  padding: thPad.normal,
                  textAlign: "right",
                  fontSize: thFont.normal,
                  ...styles.columns.tempi,
                }}
              >
                Tempi gara
              </th>

              <th
                style={{
                  ...styles.thBase,
                  padding: thPad.center,
                  textAlign: "center",
                  fontSize: thFont.small,
                  ...currentPenaltyColumn,
                }}
              >
                Direzione Gara
              </th>

              <th
                style={{
                  ...styles.thBase,
                  padding: thPad.normal,
                  textAlign: "right",
                  fontSize: thFont.normal,
                  ...styles.columns.bestLap,
                }}
              >
                Miglior giro
              </th>

                            {!hidePoints && (
                <th
                  style={{
                    ...styles.thBase,
                    padding: thPad.normal,
                    textAlign: "center",
                    fontSize: thFont.normal,
                    ...currentPointsColumn,
                  }}
                >
                  Punti
                </th>
              )}

              {showMeta && (
                <th
                  style={{
                    ...styles.thBase,
                    padding: thPad.normal,
                    textAlign: "center",
                    fontSize: 12,
                    ...styles.columns.gara,
                  }}
                >
                  Gara
                </th>
              )}

              {showMeta && (
                <th
                  style={{
                    ...styles.thBase,
                    padding: thPad.normal,
                    textAlign: "center",
                    fontSize: 12,
                    ...styles.columns.lega,
                  }}
                >
                  Lega
                </th>
              )}

              {showLobby && (
                <th
                  style={{
                    ...styles.thBase,
                    padding: thPad.normal,
                    textAlign: "center",
                    fontSize: 12,
                    ...styles.columns.lobby,
                  }}
                >
                  Lobby
                </th>
              )}
            </tr>
          </thead>

          <tbody>
            {previewRows.map((r, i) => {
              const tempo = tempoLikeGt7(r)
              const isDsqRow = (r.tempoTotaleGara || "").trim().toUpperCase() === "DSQ"
const isRecoveredDsqRow = isDsqRow && r.sourcePosGara >= 9000

const rowStyle = getPrtTableRowStyle(
  r.posGara,
  i,
  isDsqRow && !isRecoveredDsqRow
)

              return (
                <tr
                  key={`${r.sourcePosGara}-${r.pilota}-${i}`}
                  style={rowStyle}
                >
                  <TableCell
                    exporting={exporting}
                    align="center"
                    style={{
                      ...styles.columns.pos,
                      ...(exporting
                        ? PRT_ROW_STYLES.posCellExport
                        : PRT_ROW_STYLES.posCellLive),
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "center" }}>
                      <PosBadge pos={r.posGara} exporting={exporting} />
                    </div>
                  </TableCell>

                  <TableCell
                    exporting={exporting}
                    style={
                      exporting
                        ? r.posGara === 1
                          ? PRT_ROW_STYLES.driverExportLeader
                          : PRT_ROW_STYLES.driverExportNormal
                        : PRT_ROW_STYLES.driverLive
                    }
                  >
                    {renderPrtDriverCell({
                      row: r,
                      exporting,
                    })}
                  </TableCell>

                  <TableCell
                    exporting={exporting}
                    dim
                    style={exporting ? PRT_ROW_STYLES.carExport : PRT_ROW_STYLES.carLive}
                  >
                    {renderPrtCarCell({
                      row: r,
                      exporting,
                    })}
                  </TableCell>

                  <TableCell
                    exporting={exporting}
                    align="right"
                    mono
                    dim={!r.tempoQualifica && (r.pole || "").trim().toUpperCase() !== "POLE"}
                    style={exporting ? PRT_ROW_STYLES.qualiExport : PRT_ROW_STYLES.qualiLive}
                  >
                    {renderPrtQualifyingCell({
                      row: r,
                      exporting,
                    })}
                  </TableCell>

                  <TableCell
                    exporting={exporting}
                    align="right"
                    mono
                    style={exporting ? PRT_ROW_STYLES.tempoExport : PRT_ROW_STYLES.tempoLive}
                  >
                    {(() => {
  const upperTempo = tempo.trim().toUpperCase()
  const isAbsence = upperTempo === "ASS-I" || upperTempo === "ASS-G"

  if (!exporting && isAbsence && onAbsenceClick) {
    return (
      <button
        type="button"
        onClick={() => onAbsenceClick(r)}
        title="Clicca per cambiare il tipo di assenza"
        style={{
  padding: 0,
  margin: 0,
  border: "none",
  background: "transparent",
  cursor: "pointer",
  font: "inherit",
  color: "inherit",
  lineHeight: "inherit",
}}
      >
        <span
  style={{
    position: "relative",
    display: "inline-flex",
  }}
>
  {renderTempoCell(tempo, false, compactStatusPills)}

  {!verifiedAbsences?.[getPrtRowStableKey(r.sourcePosGara)] && (
    <span
      title="Assenza da verificare"
      style={{
        position: "absolute",
        top: -4,
        right: -5,
        width: 7,
        height: 7,
        borderRadius: "50%",
        background: "#ffffff",
        boxShadow: "0 0 6px rgba(255,255,255,0.9)",
        pointerEvents: "none",
      }}
    />
  )}
</span>
      </button>
    )
  }

  return renderTempoCell(tempo, exporting, compactStatusPills)
})()}
                  </TableCell>

                  <TableCell
                    exporting={exporting}
                    align="center"
                    mono
                    dim={(() => {
                      const key = getPrtRowStableKey(r.sourcePosGara)
                      const penaltySeconds = penalties[key] || 0
return penaltySeconds === 0 && !isDsqRow
                    })()}
                    style={{
                      ...(exporting
                        ? PRT_ROW_STYLES.penaltyExport
                        : PRT_ROW_STYLES.penaltyLive),
                      width: currentPenaltyColumn.width,
                      minWidth: currentPenaltyColumn.minWidth,
                    }}
                  >
                    {renderPrtPenaltyCell({
  row: r,
  penalties,
  dgMeasureTypes,
  dgSpecialMeasures,
  exportPenaltyTimeTextStyle,
  exporting,
  doubleAbsenceWarning:
  (unjustifiedAbsenceCounts[
    String(r.pilota || "")
      .trim()
      .toLowerCase()
      .replace(/[_\-.]+/g, "")
      .replace(/\s+/g, "")
  ] || 0) >= 2,
})}
                  </TableCell>

                  <TableCell
                    exporting={exporting}
                    align="right"
                    mono
                    dim={!r.migliorGiroGara}
                    style={exporting ? PRT_ROW_STYLES.bestLapExport : PRT_ROW_STYLES.bestLapLive}
                  >
                    {renderPrtBestLapCell({
                      row: r,
                      bestRaceLap,
                      exporting,
                    })}
                  </TableCell>

                                    {!hidePoints && (
                    <TableCell
                      exporting={exporting}
                      align="center"
                      mono
                      style={exporting ? PRT_ROW_STYLES.pointsExport : PRT_ROW_STYLES.pointsLive}
                    >
                      {renderPrtPointsCell({
                        row: r,
                        bestRaceLap,
                        exporting,
                      })}
                    </TableCell>
                  )}

                  {showMeta && (
                    <TableCell exporting={exporting} align="center" mono dim={!unionMeta.gara}>
                      {renderPrtMetaCell({
                        type: "gara",
                        value: unionMeta.gara,
                        exporting,
                      })}
                    </TableCell>
                  )}

                  {showMeta && (
                    <TableCell exporting={exporting} align="center" mono dim={!unionMeta.lega}>
                      {renderPrtMetaCell({
                        type: "lega",
                        value: unionMeta.lega,
                        exporting,
                      })}
                    </TableCell>
                  )}

                  {showLobby && (
                    <TableCell exporting={exporting} align="center" mono dim={!unionMeta.lobby}>
                      {renderPrtMetaCell({
                        type: "lobby",
                        value: unionMeta.lobby,
                        exporting,
                      })}
                    </TableCell>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

const CHAMPIONSHIP_LEAGUES: ChampionshipLeagueKey[] = [
  "STAR",
  "ELITE",
  "PRO GOLD",
  "PRO SILVER",
  "PRO AMA",
  "AMA",
]

const RACE_OPTIONS = UNION_RACE_OPTIONS
const UNION_CHAMPIONSHIP_STORAGE_KEY = "albixximo_union2026_championship_state_v1"
const UNION_FINALISTS_EXCLUDED_STORAGE_KEY =
  "albixximo_union2026_finalists_excluded_v1"
const UNION_CURRENT_RACE_STORAGE_KEY = "albixximo_union2026_current_race_v1"
const UNION_FINALS_MODE_STORAGE_KEY = "albixximo_union2026_finals_mode_v1"
const UNION_SELECTED_RANK_STORAGE_KEY = "albixximo_union2026_selected_rank_v1"
const UNION_DRIVER_RANK_MAP_STORAGE_KEY = "albixximo_union2026_driver_rank_map_v1"
const UNION_DRIVER_TEAM_OVERRIDE_STORAGE_KEY =
  "albixximo_union2026_driver_team_override_v1"
const UNION_DRIVER_ALIAS_MAP_STORAGE_KEY = "albixximo_union2026_driver_alias_map_v1"
const UNION_DRIVER_ID_CORRECTIONS_STORAGE_KEY =
  "union-driver-id-corrections-v1"
const vampireWarsFontStyle = `
  @font-face {
    font-family: 'VampireWars';
    src: url('/fonts/VampireWars.ttf') format('truetype');
    font-weight: normal;
    font-style: normal;
    font-display: swap;
  }
`

export default function Page() {
  // UNION - Popup interno per la visibilità delle provvisorie
const [unionProvisionalExportDialog, setUnionProvisionalExportDialog] =
  useState<"preview" | "export" | null>(null)
  const [unionOfficialRaceDialog, setUnionOfficialRaceDialog] =
  useState<"preview" | "export" | null>(null)
  const [unionOfficialRaceForExport, setUnionOfficialRaceForExport] =
  useState<number | null>(null)
  // UNION FINALI - Sorgente dati per l'anteprima
const [unionFinalistsSource, setUnionFinalistsSource] =
  useState<"provisional" | "definitive">("provisional")
  const [unionShowFinalists, setUnionShowFinalists] = useState(false)
const [unionShowFinalResults, setUnionShowFinalResults] = useState(false)
const [unionShowStatistics, setUnionShowStatistics] = useState(false)
const [unionShowSuperfinals, setUnionShowSuperfinals] = useState(false)
  const [unionFinalistsManagerOpen, setUnionFinalistsManagerOpen] =
  useState(false)
  const [unionStatisticsManagerOpen, setUnionStatisticsManagerOpen] =
  useState(false)

useEffect(() => {
  if (!unionStatisticsManagerOpen) return

  const previousOverflow = document.body.style.overflow
  const previousHtmlOverflow =
    document.documentElement.style.overflow

  document.body.style.overflow = "hidden"
  document.documentElement.style.overflow = "hidden"

  return () => {
    document.body.style.overflow = previousOverflow
    document.documentElement.style.overflow =
      previousHtmlOverflow
  }
}, [unionStatisticsManagerOpen])

  const [unionStatisticsBackup, setUnionStatisticsBackup] =
  useState<BackupFile | null>(null)


const [unionStatisticsTeamOverrides, setUnionStatisticsTeamOverrides] =
  useState<Record<string, string>>({
    "H7-25 YT": "PRT",
    "CBR_Baffokiller_": "CBR",
    "M.Pirrello": "GTID",
    "MMS_Babide46": "MMS",
    "SRT Kaido": "SRT",
    "SimoneVal8": "CBR",
    "margotone": "PRT",
    "A.D’Alba": "GTID",
    "RCE_Patrick85": "RCE",
    "Vanveremberg-87": "SMI",
    "M. Genovese": "SRT",
    "EVO_Piraz": "EVO",
    "SMI_K67AVE": "SMI",
    "RRT_muso_2692_gt": "RRT",
    "F. Tommasini": "CBR",
    "M. Mastantuono": "RSR",
    "GTID _pienobonus": "GTID",
    "SCGT-Salvatore": "SCGT",
    "Ermau07": "RRT",
    "domydero": "SCGT",
"TER_Sukku": "SCGT",
  })

  const [unionStatisticsEditingPilot, setUnionStatisticsEditingPilot] =
  useState<string | null>(null)

const [unionStatisticsTeamDraft, setUnionStatisticsTeamDraft] =
  useState("")

  const [unionStatisticsFinalized, setUnionStatisticsFinalized] =
  useState(false)


const [unionStatisticsImportError, setUnionStatisticsImportError] =
  useState("")

const [
  unionDefinitiveStatistics,
  setUnionDefinitiveStatistics
] = useState<UnionDefinitiveStatistics | null>(null)

  const unionStatisticsWins = useMemo(
  () =>
    unionStatisticsBackup
      ? calculateUnionTeamWins(
          unionStatisticsBackup,
          unionStatisticsTeamOverrides
        )
      : null,
  [unionStatisticsBackup, unionStatisticsTeamOverrides]
)

const unionStatisticsPodiums = useMemo(
  () =>
    unionStatisticsBackup
      ? calculateUnionTeamPodiums(
          unionStatisticsBackup,
          unionStatisticsTeamOverrides
        )
      : unionDefinitiveStatistics
        ? {
            ranking: unionDefinitiveStatistics.podiums.ranking,
            totalPodiums: unionDefinitiveStatistics.podiums.total,
            lobbiesChecked: unionDefinitiveStatistics.podiums.lobbiesChecked,
            unresolvedPilots: [],
            missingPodiums: [],
          }
        : null,
  [unionStatisticsBackup, unionStatisticsTeamOverrides, unionDefinitiveStatistics]
)

const unionStatisticsAbsences = useMemo(
  () =>
    unionStatisticsBackup
      ? calculateUnionTeamAbsences(
          unionStatisticsBackup,
          unionStatisticsTeamOverrides
        )
      : unionDefinitiveStatistics
        ? {
            ranking: unionDefinitiveStatistics.absences.ranking,
            totalAbsences: unionDefinitiveStatistics.absences.total,
            totalJustified: unionDefinitiveStatistics.absences.totalJustified,
            totalUnjustified: unionDefinitiveStatistics.absences.totalUnjustified,
            lobbiesChecked: unionDefinitiveStatistics.absences.lobbiesChecked,
            unresolvedPilots: [],
          }
        : null,
  [unionStatisticsBackup, unionStatisticsTeamOverrides, unionDefinitiveStatistics]
)

const unionStatisticsPenalties = useMemo(
  () =>
    unionStatisticsBackup
      ? calculateUnionTeamPenalties(
          unionStatisticsBackup,
          unionStatisticsTeamOverrides
        )
      : unionDefinitiveStatistics
        ? {
            ranking: unionDefinitiveStatistics.penalties.ranking,
            totalPenalties: unionDefinitiveStatistics.penalties.total,
            lobbiesChecked: unionDefinitiveStatistics.penalties.lobbiesChecked,
            unresolvedPilots: [],
          }
        : null,
  [unionStatisticsBackup, unionStatisticsTeamOverrides, unionDefinitiveStatistics]
)

const unionStatisticsWithdrawals = useMemo(
  () =>
    unionStatisticsBackup
      ? calculateUnionTeamWithdrawals(
          unionStatisticsBackup,
          unionStatisticsTeamOverrides
        )
      : unionDefinitiveStatistics
        ? {
            ranking: unionDefinitiveStatistics.withdrawals.ranking,
            totalWithdrawals: unionDefinitiveStatistics.withdrawals.total,
            totalInitialPilots: unionDefinitiveStatistics.withdrawals.totalInitialPilots,
            totalActivePilots: unionDefinitiveStatistics.withdrawals.totalActivePilots,
            unresolvedPilots: [],
          }
        : null,
  [unionStatisticsBackup, unionStatisticsTeamOverrides, unionDefinitiveStatistics]
)

const unionStatisticsPoles = useMemo(
  () =>
    unionStatisticsBackup
      ? calculateUnionTeamPoles(
          unionStatisticsBackup,
          unionStatisticsTeamOverrides
        )
      : unionDefinitiveStatistics
        ? {
            ranking: unionDefinitiveStatistics.poles.ranking,
            totalPoles: unionDefinitiveStatistics.poles.total,
            lobbiesChecked: unionDefinitiveStatistics.poles.lobbiesChecked,
            unresolvedPilots: [],
            missingPoles: [],
          }
        : null,
  [unionStatisticsBackup, unionStatisticsTeamOverrides, unionDefinitiveStatistics]
)

const unionStatisticsFastestLaps = useMemo(
  () =>
    unionStatisticsBackup
      ? calculateUnionTeamFastestLaps(
          unionStatisticsBackup,
          unionStatisticsTeamOverrides
        )
      : unionDefinitiveStatistics
        ? {
            ranking: unionDefinitiveStatistics.fastestLaps.ranking,
            totalFastestLaps: unionDefinitiveStatistics.fastestLaps.total,
            lobbiesChecked: unionDefinitiveStatistics.fastestLaps.lobbiesChecked,
            unresolvedPilots: [],
            missingFastestLaps: [],
          }
        : null,
  [unionStatisticsBackup, unionStatisticsTeamOverrides, unionDefinitiveStatistics]
)

const unionStatisticsCarUsage = useMemo(
  () =>
    unionStatisticsBackup
      ? calculateUnionCarUsage(unionStatisticsBackup)
      : unionDefinitiveStatistics
        ? {
            ranking: unionDefinitiveStatistics.carUsage.ranking,
            totalCars: unionDefinitiveStatistics.carUsage.total,
          }
        : null,
  [unionStatisticsBackup, unionDefinitiveStatistics]
)

const unionStatisticsAbsoluteRecords = useMemo(
  () =>
    unionStatisticsBackup
      ? calculateUnionAbsoluteRecords(
          unionStatisticsBackup,
          unionStatisticsTeamOverrides
        )
      : unionDefinitiveStatistics
        ? unionDefinitiveStatistics.absoluteRecords
        : null,
  [unionStatisticsBackup, unionStatisticsTeamOverrides, unionDefinitiveStatistics]
)

const [unionFinalistsExcluded, setUnionFinalistsExcluded] =
  useState<Partial<Record<ChampionshipLeagueKey, string[]>>>({})

const [unionFinalistsExcludedHydrated, setUnionFinalistsExcludedHydrated] =
  useState(false)

useEffect(() => {
  try {
    const raw = window.localStorage.getItem(
      UNION_FINALISTS_EXCLUDED_STORAGE_KEY
    )

    if (raw) {
      const parsed = JSON.parse(raw)

      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        const restored: Partial<
          Record<ChampionshipLeagueKey, string[]>
        > = {}

        for (const league of UNION_RANKS) {
          if (Array.isArray(parsed[league])) {
            restored[league] = parsed[league].filter(
              (name: unknown): name is string =>
                typeof name === "string"
            )
          }
        }

        setUnionFinalistsExcluded(restored)
      }
    }
  } catch {
    // Nessuna esclusione salvata
  } finally {
    setUnionFinalistsExcludedHydrated(true)
  }
}, [])

useEffect(() => {
  if (!unionFinalistsExcludedHydrated) return

  window.localStorage.setItem(
    UNION_FINALISTS_EXCLUDED_STORAGE_KEY,
    JSON.stringify(unionFinalistsExcluded)
  )
}, [unionFinalistsExcluded, unionFinalistsExcludedHydrated])


  const [unionShowProvisionalForExport, setUnionShowProvisionalForExport] =
  useState(false)
  const [unionPublishedProvisionalDays, setUnionPublishedProvisionalDays] =
  useState<string[]>(["lunedi"])
  // UNION - Data e ora aggiornamento provvisorie
const [unionProvisionalUpdateDate, setUnionProvisionalUpdateDate] =
  useState("")

const [unionProvisionalUpdateTime, setUnionProvisionalUpdateTime] =
  useState("")
  const [files, setFiles] = useState<File[]>([])
  const [shortLobbyMode, setShortLobbyMode] = useState(false)
  const [csv, setCsv] = useState("")
  const [rows, setRows] = useState<ExtractRow[]>([])
  const [qualiRows, setQualiRows] = useState<QualiRow[]>([])
  const [unionMeta, setUnionMeta] = useState<UnionMeta>({ gara: "", lobby: "", lega: "" })
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState("")
  const [showTable, setShowTable] = useState(true)
  const [showReq, setShowReq] = useState(false)
  const [prtMode, setPrtMode] = useState(true)
  const [unionMode, setUnionMode] = useState(false)
  const [penalties, setPenalties] = useState<PenaltyMap>({})

const [dgMeasureTypes, setDgMeasureTypes] = useState<
  Record<string, DgMeasureType>
>({})
const [dgSpecialMeasures, setDgSpecialMeasures] =
  useState<DgSpecialMeasureMap>({})
  const [exportMetaInPng, setExportMetaInPng] = useState(false)
  const [lapOverrides, setLapOverrides] = useState<Record<string, string>>({})
  const [dnfOverrides, setDnfOverrides] = useState<DnfOverrideMap>({})
  const [absenceOverrides, setAbsenceOverrides] = useState<AbsenceOverrideMap>({})
  const [verifiedAbsences, setVerifiedAbsences] = useState<Record<string, boolean>>({})
  const [manualDsqOverrides, setManualDsqOverrides] =
  useState<ManualDsqOverrideMap>({})
  const [showExportModal, setShowExportModal] = useState(false)
  const [showProvisionalExportModal, setShowProvisionalExportModal] = useState(false)
  const [provisionalRenderData, setProvisionalRenderData] = useState<{
  lobby: string
  league: UnionRankKey
  raceNumber: number
  snapshot: SavedLeagueSnapshot
} | null>(null)
const [provisionalExportRace, setProvisionalExportRace] = useState<number>(2)
const [provisionalExportDay, setProvisionalExportDay] = useState<string>("lunedi")
const [provisionalExportLobby, setProvisionalExportLobby] = useState<string>("A1")
const [showDefinitiveExportModal, setShowDefinitiveExportModal] = useState(false)

const [definitiveExportRace, setDefinitiveExportRace] = useState<number>(2)

const [definitiveExportLeague, setDefinitiveExportLeague] =
  useState<ChampionshipLeagueKey>("STAR")

const [definitiveRenderData, setDefinitiveRenderData] = useState<{
  lobby: string
  league: ChampionshipLeagueKey
  raceNumber: number
  snapshot: SavedLeagueSnapshot
} | null>(null)
  const [manualGaraOverride, setManualGaraOverride] = useState("")
  const [manualLegaOverride, setManualLegaOverride] = useState("")



  const [manualPilotOverrides, setManualPilotOverrides] = useState<Record<number, string>>({})
  const [manualAutoOverrides, setManualAutoOverrides] = useState<Record<number, string>>({})
  const [manualDistaccoOverrides, setManualDistaccoOverrides] = useState<Record<number, string>>({})
  
const [currentRace, setCurrentRace] = useState<number>(1)
const [unionFinalsMode, setUnionFinalsMode] = useState(false)



const [selectedLeague, setSelectedLeague] = useState<ChampionshipLeagueKey>("ELITE")
const [selectedLobby, setSelectedLobby] = useState<string>(
  UNION_LOBBIES_BY_RANK.ELITE[0]
)

const [expectedLobbyDrivers, setExpectedLobbyDrivers] = useState<string[]>([])
const [expectedLobbyDriversDraft, setExpectedLobbyDriversDraft] = useState("")

const [championshipState, setChampionshipState] = useState<ChampionshipState>({
  races: {},
  finals: {},
  roundMovements: {},
  expectedDrivers: {},
  driverCars: {},
  closedLobbies: {},
  incompleteLobbies: {},
})
const [drawerOpen, setDrawerOpen] = useState(false)

const [drawerBulkDrafts, setDrawerBulkDrafts] = useState<Record<ChampionshipLeagueKey, string>>({
  STAR: "",
  ELITE: "",
  "PRO GOLD": "",
  "PRO SILVER": "",
  "PRO AMA": "",
  AMA: "",
})

const [drawerDrafts, setDrawerDrafts] = useState<Record<ChampionshipLeagueKey, string>>({
  STAR: "",
  ELITE: "",
  "PRO GOLD": "",
  "PRO SILVER": "",
  "PRO AMA": "",
  AMA: "",
})

const [driverLeagueMap, setDriverLeagueMap] = useState<DriverLeagueMap>(() => ({
  STAR: [...UNION_DRIVER_NAMES_BY_RANK.STAR],
  ELITE: [...UNION_DRIVER_NAMES_BY_RANK.ELITE],
  "PRO GOLD": [...UNION_DRIVER_NAMES_BY_RANK["PRO GOLD"]],
  "PRO SILVER": [...UNION_DRIVER_NAMES_BY_RANK["PRO SILVER"]],
  "PRO AMA": [...UNION_DRIVER_NAMES_BY_RANK["PRO AMA"]],
  AMA: [...UNION_DRIVER_NAMES_BY_RANK.AMA],
}))

const [workbenchDriverLeagueMap, setWorkbenchDriverLeagueMap] = useState<DriverLeagueMap>(() => ({
  STAR: [...UNION_DRIVER_NAMES_BY_RANK.STAR],
  ELITE: [...UNION_DRIVER_NAMES_BY_RANK.ELITE],
  "PRO GOLD": [...UNION_DRIVER_NAMES_BY_RANK["PRO GOLD"]],
  "PRO SILVER": [...UNION_DRIVER_NAMES_BY_RANK["PRO SILVER"]],
  "PRO AMA": [...UNION_DRIVER_NAMES_BY_RANK["PRO AMA"]],
  AMA: [...UNION_DRIVER_NAMES_BY_RANK.AMA],
}))

const [driverLeagueMapHydrated, setDriverLeagueMapHydrated] = useState(false)

function cloneDriverLeagueMap(source: DriverLeagueMap): DriverLeagueMap {
  return {
    STAR: [...(source.STAR || [])],
    ELITE: [...(source.ELITE || [])],
    "PRO GOLD": [...(source["PRO GOLD"] || [])],
    "PRO SILVER": [...(source["PRO SILVER"] || [])],
    "PRO AMA": [...(source["PRO AMA"] || [])],
    AMA: [...(source.AMA || [])],
  }
}

const [driverTeamOverrides, setDriverTeamOverrides] =
  useState<UnionDriverTeamOverrideMap>({})

const [driverTeamOverridesHydrated, setDriverTeamOverridesHydrated] =
  useState(false)

const [editingDriverTeam, setEditingDriverTeam] = useState<string | null>(null)

const [editingDriverTeamDraft, setEditingDriverTeamDraft] = useState("")

const [highlightDrawerPilot, setHighlightDrawerPilot] = useState<string | null>(null)

const [dismissedUnknownDriverIds, setDismissedUnknownDriverIds] = useState<string[]>([])

  const [driverAliasMap, setDriverAliasMap] = useState<DriverAliasMap>({
  STAR: {},
  ELITE: {},
  "PRO GOLD": {},
  "PRO SILVER": {},
  "PRO AMA": {},
  AMA: {},
})

const [unknownDriverSelections, setUnknownDriverSelections] = useState<Record<string, string>>({})
const [driverIdCorrections, setDriverIdCorrections] = useState<
  Record<string, string>
>({})
const [uploadedLeagueHtmls, setUploadedLeagueHtmls] = useState<
  Partial<Record<ChampionshipLeagueKey, string>>
>({})
const [unionOfficialLeagueHtmls, setUnionOfficialLeagueHtmls] = useState<
  Partial<Record<ChampionshipLeagueKey, string>>
>({})
const openUnionOfficialHtmlDb = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open("union-official-html-db", 2)

    request.onupgradeneeded = () => {
      const db = request.result

      if (!db.objectStoreNames.contains("races")) {
        db.createObjectStore("races")
      }

      if (!db.objectStoreNames.contains("statistics")) {
        db.createObjectStore("statistics")
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

const saveUnionOfficialHtmls = async (
  race: number,
  htmls: Partial<Record<ChampionshipLeagueKey, string>>
): Promise<void> => {
  const db = await openUnionOfficialHtmlDb()

  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction("races", "readwrite")

      transaction.objectStore("races").put(htmls, race)

      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error)
      transaction.onabort = () => reject(transaction.error)
    })
  } finally {
    db.close()
  }
}

const loadUnionOfficialHtmls = async (
  race: number
): Promise<Partial<Record<ChampionshipLeagueKey, string>> | null> => {
  const db = await openUnionOfficialHtmlDb()

  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction("races", "readonly")
      const request = transaction.objectStore("races").get(race)

      request.onsuccess = () => resolve(request.result ?? null)
      request.onerror = () => reject(request.error)
    })
  } finally {
    db.close()
  }
}
type UnionDefinitiveStatistics = {
  schemaVersion: number
  type: string
  savedAt: string
  racesIncluded: number[]
  sourceBackupSavedAt: string

  initialDrivers: {
    total: number
    teams: number
    byTeam: Record<string, number>
  }

  teamOverrides: Record<string, string>

  podiums: {
    total: number
    lobbiesChecked: number
    ranking: ReturnType<typeof calculateUnionTeamPodiums>["ranking"]
  }

  poles: {
    total: number
    lobbiesChecked: number
    ranking: ReturnType<typeof calculateUnionTeamPoles>["ranking"]
  }

  fastestLaps: {
    total: number
    lobbiesChecked: number
    ranking: ReturnType<typeof calculateUnionTeamFastestLaps>["ranking"]
  }

  carUsage: {
    total: number
    raceIncluded: number
    ranking: ReturnType<typeof calculateUnionCarUsage>["ranking"]
  }

  absoluteRecords: ReturnType<typeof calculateUnionAbsoluteRecords>

  absences: {
    total: number
    totalJustified: number
    totalUnjustified: number
    lobbiesChecked: number
    ranking: ReturnType<typeof calculateUnionTeamAbsences>["ranking"]
  }

  penalties: {
    total: number
    lobbiesChecked: number
    ranking: ReturnType<typeof calculateUnionTeamPenalties>["ranking"]
  }

  withdrawals: {
    total: number
    totalInitialPilots: number
    totalActivePilots: number
    ranking: ReturnType<typeof calculateUnionTeamWithdrawals>["ranking"]
  }
}

const saveUnionDefinitiveStatistics = async (
  statistics: UnionDefinitiveStatistics
): Promise<void> => {
  const db = await openUnionOfficialHtmlDb()

  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(
        "statistics",
        "readwrite"
      )

      transaction
        .objectStore("statistics")
        .put(statistics, "round2-definitive")

      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error)
      transaction.onabort = () => reject(transaction.error)
    })
  } finally {
    db.close()
  }
}

const loadUnionDefinitiveStatistics = async (): Promise<UnionDefinitiveStatistics | null> => {
  const db = await openUnionOfficialHtmlDb()

  try {
    return await new Promise<UnionDefinitiveStatistics | null>((resolve, reject) => {
      const transaction = db.transaction(
        "statistics",
        "readonly"
      )

      const request = transaction
        .objectStore("statistics")
        .get("round2-definitive")

      request.onsuccess = () => resolve(request.result ?? null)
      request.onerror = () => reject(request.error)
    })
  } finally {
    db.close()
  }
}



useEffect(() => {
  let active = true

  loadUnionDefinitiveStatistics()
    .then((statistics) => {
      if (!active || !statistics) return

      setUnionDefinitiveStatistics(statistics)
      setUnionStatisticsFinalized(true)
    })
    .catch((error) => {
      console.error(
        "Errore recupero statistiche definitive:",
        error
      )
    })

  return () => {
    active = false
  }
}, [])

const [loadingLeagueHtmls, setLoadingLeagueHtmls] = useState<
  Partial<Record<ChampionshipLeagueKey, boolean>>
>({})
const [movementPanelOpen, setMovementPanelOpen] = useState(false)

const [movementDraftLeague, setMovementDraftLeague] =
  useState<ChampionshipLeagueKey>(selectedLeague)

const [movementDraftDriverName, setMovementDraftDriverName] = useState("")
const [movementDraftType, setMovementDraftType] = useState<MovementType>("promote")
const [movementDraftTargetLeague, setMovementDraftTargetLeague] =
  useState<ChampionshipLeagueKey>("ELITE")
const [movementDrawerAction, setMovementDrawerAction] =
  useState<MovementDrawerAction>("move")

const [movementDraftTargetDriver, setMovementDraftTargetDriver] = useState("")

const [showConfirmSaveLeagueModal, setShowConfirmSaveLeagueModal] = useState(false)
const [showSaveLeagueSuccessModal, setShowSaveLeagueSuccessModal] = useState(false)
const [showConfirmResetRaceModal, setShowConfirmResetRaceModal] = useState(false)
const [pendingSaveLeagueMode, setPendingSaveLeagueMode] = useState<"save" | "overwrite">("save")
const [lastSaveLeagueMode, setLastSaveLeagueMode] = useState<"save" | "overwrite">("save")
const [lastSavedLeagueName, setLastSavedLeagueName] = useState<ChampionshipLeagueKey | null>(null)

  const [showPilotModal, setShowPilotModal] = useState(false)
const [manualPilotDraft, setManualPilotDraft] = useState<Record<number, string>>({})
const [showAutoModal, setShowAutoModal] = useState(false)
const [manualAutoDraft, setManualAutoDraft] = useState<Record<number, string>>({})
const [showDistaccoModal, setShowDistaccoModal] = useState(false)
const [manualDistaccoDraft, setManualDistaccoDraft] = useState<Record<number, string>>({})
const [showQualiModal, setShowQualiModal] = useState(false)
// UNION — Importazione manuale lobby (JSON v1)
const [showManualImportModal, setShowManualImportModal] = useState(false)
const [manualImportJson, setManualImportJson] = useState("")
const [manualImportError, setManualImportError] = useState("")
const [manualImportValidated, setManualImportValidated] = useState(false)
const [manualQualiOverrides, setManualQualiOverrides] = useState<Record<number, string>>({})
const [manualQualiDraft, setManualQualiDraft] = useState<Record<number, string>>({})
const [showMovementCreatedModal, setShowMovementCreatedModal] = useState(false)
const [showApplyMovementsModal, setShowApplyMovementsModal] = useState(false)
const [lastCreatedMovement, setLastCreatedMovement] = useState<LeagueMovementEntry | null>(null)
const [showApplyLastMovementModal, setShowApplyLastMovementModal] = useState(false)

  const [exportTexts, setExportTexts] = useState({
  mainTitle: "UNION 2026 - ROUND 2",
  sideLabel: "Inserire Circuito Attuale",
  subtitle: "UNION Timing Assistant",
  })
  const [pendingHeaderExportType, setPendingHeaderExportType] = useState<"png" | "championship-html" | null>(null)

  const [exportTextsDraft, setExportTextsDraft] = useState(exportTexts)

  const [dgOpen, setDgOpen] = useState(false)

  const fileInputRef = useRef<HTMLInputElement | null>(null)
const backupInputRef = useRef<HTMLInputElement | null>(null)
const htmlFilesInputRef = useRef<HTMLInputElement | null>(null)
const exportRef = useRef<HTMLDivElement | null>(null)
const provisionalExportRef = useRef<HTMLDivElement | null>(null)
const definitiveExportRef = useRef<HTMLDivElement | null>(null)
const championshipExportBannerRef = useRef<HTMLDivElement | null>(null)
const championshipExportTableRef = useRef<HTMLDivElement | null>(null)
const appHeaderExportRef = useRef<HTMLDivElement | null>(null)
const championshipHtmlExportRef = useRef<HTMLDivElement | null>(null)

useEffect(() => {
  const style = document.createElement("style")

  style.innerHTML = `
    @font-face {
      font-family: 'VampireWars';
      src: url('/fonts/VampireWars.ttf') format('truetype');
    }
  `

  document.head.appendChild(style)

  return () => {
    document.head.removeChild(style)
  }
}, [])

  const canRun = useMemo(() => files.length >= 2, [files])
  const effectiveGara = useMemo(() => {
  if (unionFinalsMode) return "6"

  const detected = String(unionMeta.gara || "").trim()
  return String(manualGaraOverride || detected || "").trim()
}, [manualGaraOverride, unionMeta.gara, unionFinalsMode])

const effectiveLega = useMemo(() => {
  const detected = String(unionMeta.lega || "").trim()
  return String(manualLegaOverride || detected || "").trim()
}, [manualLegaOverride, unionMeta.lega])

const normalizedGaraForOutput = useMemo(() => {
  if (unionFinalsMode) return "6"

  const raw = String(effectiveGara || "").trim()

  if (!raw) return "-"
  if (raw === "-") return "-"
  if (raw === "18") return "-"

  return raw
}, [effectiveGara, unionFinalsMode])

  useEffect(() => {
  const style = document.createElement("style")
  style.innerHTML = `
    @keyframes unionLoadSlide {
      0% { left: -35%; }
      50% { left: 100%; }
      100% { left: -35%; }
    }

    @keyframes unionLoadShine {
      0% { left: -20%; }
      50% { left: 100%; }
      100% { left: -20%; }
    }
  `
  document.head.appendChild(style)

  return () => {
    document.head.removeChild(style)
  }
}, [])

useEffect(() => {
  setManualLegaOverride(selectedLeague)
}, [selectedLeague])

useEffect(() => {
  setMovementDraftLeague(selectedLeague)
}, [selectedLeague])

useEffect(() => {
  if (typeof window === "undefined") return

  try {
    const savedFinalsMode = window.localStorage.getItem(UNION_FINALS_MODE_STORAGE_KEY)
setUnionFinalsMode(savedFinalsMode === "true")
    const rawRace = window.localStorage.getItem(UNION_CURRENT_RACE_STORAGE_KEY)
    const parsedRace = Number(rawRace)
    if (Number.isFinite(parsedRace) && parsedRace >= 1 && parsedRace <= 5) {
  setCurrentRace(parsedRace)
}

    const rawLeague = window.localStorage.getItem(UNION_SELECTED_RANK_STORAGE_KEY)

if (CHAMPIONSHIP_LEAGUES.includes(rawLeague as ChampionshipLeagueKey)) {
  setSelectedLeague(rawLeague as ChampionshipLeagueKey)
}

    const rawState = window.localStorage.getItem(UNION_CHAMPIONSHIP_STORAGE_KEY)
    if (rawState) {
      const parsedState = JSON.parse(rawState)
      if (parsedState && typeof parsedState === "object" && typeof parsedState.races === "object") {
  const restoredRaces =
  parsedState.races && typeof parsedState.races === "object"
    ? parsedState.races
    : {}

setChampionshipState({
  races: restoredRaces,
  finals:
    parsedState.finals &&
    typeof parsedState.finals === "object" &&
    !Array.isArray(parsedState.finals)
      ? parsedState.finals
      : {},
    finalsExpectedDrivers:
    parsedState.finalsExpectedDrivers &&
    typeof parsedState.finalsExpectedDrivers === "object" &&
    !Array.isArray(parsedState.finalsExpectedDrivers)
      ? parsedState.finalsExpectedDrivers
      : {},
      roundMovements:
    parsedState.roundMovements && typeof parsedState.roundMovements === "object"
      ? parsedState.roundMovements
      : {},
  expectedDrivers:
    parsedState.expectedDrivers && typeof parsedState.expectedDrivers === "object"
      ? parsedState.expectedDrivers
      : {},
    driverCars: buildUnionDriverCarsFromRaces(restoredRaces),
  closedLobbies:
    parsedState.closedLobbies &&
    typeof parsedState.closedLobbies === "object" &&
    !Array.isArray(parsedState.closedLobbies)
      ? parsedState.closedLobbies
      : {},
        incompleteLobbies:
    parsedState.incompleteLobbies &&
    typeof parsedState.incompleteLobbies === "object" &&
    !Array.isArray(parsedState.incompleteLobbies)
      ? parsedState.incompleteLobbies
      : {},
})
}
    }

    const rawDriverLeagueMap = window.localStorage.getItem(UNION_DRIVER_RANK_MAP_STORAGE_KEY)

if (rawDriverLeagueMap) {
  const parsedDriverLeagueMap = JSON.parse(rawDriverLeagueMap) as Partial<
    Record<ChampionshipLeagueKey, unknown>
  >

  if (parsedDriverLeagueMap && typeof parsedDriverLeagueMap === "object") {
    const nextDriverLeagueMap: DriverLeagueMap = {
      STAR: Array.isArray(parsedDriverLeagueMap.STAR) ? parsedDriverLeagueMap.STAR : [],
      ELITE: Array.isArray(parsedDriverLeagueMap.ELITE) ? parsedDriverLeagueMap.ELITE : [],
      "PRO GOLD": Array.isArray(parsedDriverLeagueMap["PRO GOLD"])
        ? parsedDriverLeagueMap["PRO GOLD"]
        : [],
      "PRO SILVER": Array.isArray(parsedDriverLeagueMap["PRO SILVER"])
        ? parsedDriverLeagueMap["PRO SILVER"]
        : [],
      "PRO AMA": Array.isArray(parsedDriverLeagueMap["PRO AMA"])
        ? parsedDriverLeagueMap["PRO AMA"]
        : [],
      AMA: Array.isArray(parsedDriverLeagueMap.AMA) ? parsedDriverLeagueMap.AMA : [],
    }

    const hasSavedDrivers = Object.values(nextDriverLeagueMap).some(
      (drivers) => drivers.length > 0
    )

    if (hasSavedDrivers) {
      setDriverLeagueMap(nextDriverLeagueMap)
      setWorkbenchDriverLeagueMap(cloneDriverLeagueMap(nextDriverLeagueMap))
    }
  }
}

setDriverLeagueMapHydrated(true)

const rawDriverAliasMap = window.localStorage.getItem(UNION_DRIVER_ALIAS_MAP_STORAGE_KEY)
if (rawDriverAliasMap) {
  const parsedDriverAliasMap = JSON.parse(rawDriverAliasMap)
  if (parsedDriverAliasMap && typeof parsedDriverAliasMap === "object") {
    setDriverAliasMap({
  STAR: parsedDriverAliasMap.STAR && typeof parsedDriverAliasMap.STAR === "object" ? parsedDriverAliasMap.STAR : {},
  ELITE: parsedDriverAliasMap.ELITE && typeof parsedDriverAliasMap.ELITE === "object" ? parsedDriverAliasMap.ELITE : {},
  "PRO GOLD":
    parsedDriverAliasMap["PRO GOLD"] && typeof parsedDriverAliasMap["PRO GOLD"] === "object"
      ? parsedDriverAliasMap["PRO GOLD"]
      : {},
  "PRO SILVER":
    parsedDriverAliasMap["PRO SILVER"] && typeof parsedDriverAliasMap["PRO SILVER"] === "object"
      ? parsedDriverAliasMap["PRO SILVER"]
      : {},
  "PRO AMA":
    parsedDriverAliasMap["PRO AMA"] && typeof parsedDriverAliasMap["PRO AMA"] === "object"
      ? parsedDriverAliasMap["PRO AMA"]
      : {},
  AMA: parsedDriverAliasMap.AMA && typeof parsedDriverAliasMap.AMA === "object" ? parsedDriverAliasMap.AMA : {},
})
  }
}

const rawDriverIdCorrections = window.localStorage.getItem(
  UNION_DRIVER_ID_CORRECTIONS_STORAGE_KEY
)

if (rawDriverIdCorrections) {
  const parsedDriverIdCorrections = JSON.parse(rawDriverIdCorrections)

  if (
    parsedDriverIdCorrections &&
    typeof parsedDriverIdCorrections === "object" &&
    !Array.isArray(parsedDriverIdCorrections)
  ) {
    setDriverIdCorrections(parsedDriverIdCorrections)
  }
}

const rawDriverTeamOverrides = window.localStorage.getItem(
  UNION_DRIVER_TEAM_OVERRIDE_STORAGE_KEY
)

if (rawDriverTeamOverrides) {
  const parsedDriverTeamOverrides = JSON.parse(rawDriverTeamOverrides)

  if (
    parsedDriverTeamOverrides &&
    typeof parsedDriverTeamOverrides === "object" &&
    !Array.isArray(parsedDriverTeamOverrides)
  ) {
    setDriverTeamOverrides(parsedDriverTeamOverrides)
  }
}

setDriverTeamOverridesHydrated(true)

  } catch {
    // nessuna azione
  }
}, [])

useEffect(() => {
  if (typeof window === "undefined") return
  window.localStorage.setItem(UNION_CURRENT_RACE_STORAGE_KEY, String(currentRace))
}, [currentRace])

useEffect(() => {
  if (typeof window === "undefined") return
  window.localStorage.setItem(
    UNION_FINALS_MODE_STORAGE_KEY,
    String(unionFinalsMode)
  )
}, [unionFinalsMode])

useEffect(() => {
  if (typeof window === "undefined") return
  window.localStorage.setItem(UNION_SELECTED_RANK_STORAGE_KEY, selectedLeague)
}, [selectedLeague])

useEffect(() => {
  if (typeof window === "undefined") return
  window.localStorage.setItem(
    UNION_CHAMPIONSHIP_STORAGE_KEY,
    JSON.stringify(championshipState)
  )
}, [championshipState])

useEffect(() => {
  if (typeof window === "undefined") return
  if (!driverLeagueMapHydrated) return

  window.localStorage.setItem(
    UNION_DRIVER_RANK_MAP_STORAGE_KEY,
    JSON.stringify(workbenchDriverLeagueMap)
  )
}, [workbenchDriverLeagueMap, driverLeagueMapHydrated])

useEffect(() => {
  if (typeof window === "undefined") return
  window.localStorage.setItem(
    UNION_DRIVER_ALIAS_MAP_STORAGE_KEY,
    JSON.stringify(driverAliasMap)
  )
}, [driverAliasMap])

useEffect(() => {
  if (typeof window === "undefined") return

  window.localStorage.setItem(
    UNION_DRIVER_ID_CORRECTIONS_STORAGE_KEY,
    JSON.stringify(driverIdCorrections)
  )
}, [driverIdCorrections])

useEffect(() => {
  if (Object.keys(driverIdCorrections).length === 0) return

  setWorkbenchDriverLeagueMap((prev) => {
    const next = cloneDriverLeagueMap(prev)

    for (const [key, correctedId] of Object.entries(driverIdCorrections)) {
      const separatorIndex = key.indexOf(":")
      if (separatorIndex < 0) continue

      const league = key.slice(0, separatorIndex) as ChampionshipLeagueKey
      const originalNormalizedId = key.slice(separatorIndex + 1)

      next[league] = (next[league] || []).map((pilot) =>
        normalizeDriverLookupName(pilot) === originalNormalizedId
          ? correctedId
          : pilot
      )
    }

    return next
  })
}, [driverIdCorrections])

useEffect(() => {
  if (typeof window === "undefined") return
  if (!driverTeamOverridesHydrated) return

  window.localStorage.setItem(
    UNION_DRIVER_TEAM_OVERRIDE_STORAGE_KEY,
    JSON.stringify(driverTeamOverrides)
  )
}, [driverTeamOverrides, driverTeamOverridesHydrated])

useEffect(() => {
  console.log("uploadedLeagueHtmls changed:", uploadedLeagueHtmls)
}, [uploadedLeagueHtmls])

useEffect(() => {
  // FINALI: area di lavoro indipendente dalle Gare 1–5.
  if (unionFinalsMode) {
  const savedFinal = championshipState.finals?.[selectedLeague]

  if (savedFinal) {
    reopenSavedLeague(
      selectedLeague,
      savedFinal.unionMeta?.lobby || selectedLobby,
      savedFinal
    )
    return
  }

    clearCurrentWorkbench(false)

  const savedFinalDrivers =
    championshipState.finalsExpectedDrivers?.[selectedLeague] || []

  setExpectedLobbyDrivers(savedFinalDrivers)
  setExpectedLobbyDriversDraft(savedFinalDrivers.join("\n"))
        setUnionMeta({
      gara: "6",
      lobby: "",
      lega: selectedLeague,
    })
    setManualGaraOverride("6")
    setManualLegaOverride(selectedLeague)
    return
  }

  const lobbyState = championshipState.races[currentRace]?.[selectedLeague]

  if (lobbyState?.[selectedLobby]) {
    reopenSavedLeague(selectedLeague, selectedLobby)
    return
  }

    const savedExpectedDrivers =
  championshipState.expectedDrivers?.[currentRace]?.[selectedLeague]?.[selectedLobby] || []

setExpectedLobbyDrivers(savedExpectedDrivers)
setExpectedLobbyDriversDraft(savedExpectedDrivers.join("\n"))
  clearCurrentWorkbench(false)

  setUnionMeta((prev) => ({
    ...prev,
    lobby: selectedLobby,
    lega: selectedLeague,
  }))

  setManualLegaOverride(selectedLeague)
  if (driverLeagueMapHydrated) {
  setWorkbenchDriverLeagueMap(cloneDriverLeagueMap(driverLeagueMap))
}
  setUnknownDriverSelections({})
}, [currentRace, selectedLeague, selectedLobby, unionFinalsMode])

function normalizeDriverNameForChampionship(value: string) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[_\-.]+/g, "")
    .replace(/\s+/g, "")
}

function isMovementRound(round: number) {
  return round >= 1 && round <= 5
}

function getAdjacentLeagues(league: ChampionshipLeagueKey): ChampionshipLeagueKey[] {
  const index = CHAMPIONSHIP_LEAGUES.indexOf(league)
  if (index === -1) return []

  const result: ChampionshipLeagueKey[] = []

  if (index > 0) {
    result.push(CHAMPIONSHIP_LEAGUES[index - 1])
  }

  if (index < CHAMPIONSHIP_LEAGUES.length - 1) {
    result.push(CHAMPIONSHIP_LEAGUES[index + 1])
  }

  return result
}

function getPrtBasePointsByPosition(pos: number): number {
  const basePointsMap: Record<number, number> = {
  1: 30,
  2: 26,
  3: 22,
  4: 18,
  5: 16,
  6: 14,
  7: 12,
  8: 10,
  9: 8,
  10: 6,
  11: 4,
  12: 2,
  13: 1,
  14: 0,
}

  return basePointsMap[pos] ?? 0
}

function buildSavedRaceCell(row: DisplayRow, bestRaceLap: string): ChampionshipRaceCell {
  const rawTempo = tempoLikeGt7(row).trim().toUpperCase()
  const isPole = (row.pole || "").trim().toUpperCase() === "POLE"
  const bestLapTime = (bestRaceLap.split("  ").pop() || "").trim()
  const isBestLap = !!bestLapTime && (row.migliorGiroGara || "").trim() === bestLapTime

  let status: ChampionshipCellStatus | null = null

  if (rawTempo === "NC") status = "NC"
else if (rawTempo === "BOX") status = "BOX"
else if (rawTempo === "DNF" || rawTempo === "DNF-I" || rawTempo === "DNFV") status = "NC"
else if (rawTempo === "ASS-I") status = "ASS-I"
else if (rawTempo === "ASS-G") status = "ASS-G"
else if (rawTempo === "DNP") status = "DNP"
else if (rawTempo === "DSQ") status = "DSQ"

  return {
    position: status ? null : row.posGara,
    status,
    pp: isPole,
    gv: isBestLap,
    points: 0,
  }
}

function buildSnapshotRacePointsMap(
  finalRows: DisplayRow[],
  bestRaceLap: string
): Record<string, number> {
  const pointsMap: Record<string, number> = {}

  const bestLapTime = (bestRaceLap.split("  ").pop() || "").trim()

  const arrivedRows = finalRows.filter((row) => {
    const rawTempo = tempoLikeGt7(row).trim().toUpperCase()
    return (
      rawTempo !== "NC" &&
rawTempo !== "DNF" &&
rawTempo !== "DNF-I" &&
rawTempo !== "DNFV" &&
rawTempo !== "DNP" &&
rawTempo !== "ASS-I" &&
rawTempo !== "ASS-G" &&
rawTempo !== "BOX" &&
rawTempo !== "DSQ"
    )
  })

  const dnfRows = finalRows.filter((row) => {
    const rawTempo = tempoLikeGt7(row).trim().toUpperCase()
    return rawTempo === "DNF" || rawTempo === "DNF-I"
  })

  const dnfvRows = finalRows.filter((row) => {
    const rawTempo = tempoLikeGt7(row).trim().toUpperCase()
    return rawTempo === "DNFV"
  })

  const dnpBoxDsqRows = finalRows.filter((row) => {
  const rawTempo = tempoLikeGt7(row).trim().toUpperCase()

  return (
    rawTempo === "NC" ||
    rawTempo === "DNP" ||
    rawTempo === "ASS-I" ||
    rawTempo === "ASS-G" ||
    rawTempo === "BOX" ||
    rawTempo === "DSQ"
  )
})

  for (const row of arrivedRows) {
    const isPole = (row.pole || "").trim().toUpperCase() === "POLE"
    const isBestLap =
      !!bestLapTime && (row.migliorGiroGara || "").trim() === bestLapTime

    let points = getPrtBasePointsByPosition(row.posGara)
    if (isPole) points += 1
    if (isBestLap) points += 1

    pointsMap[row.pilota] = points
  }

    for (const row of dnfRows) {
  const isPole = (row.pole || "").trim().toUpperCase() === "POLE"
  const isBestLap =
    !!bestLapTime && (row.migliorGiroGara || "").trim() === bestLapTime

  let points = 0

  if (isPole) points += 1
  if (isBestLap) points += 1

  pointsMap[row.pilota] = points
}

  for (const row of dnfvRows) {
    pointsMap[row.pilota] = 0
  }

  for (const row of dnpBoxDsqRows) {
    pointsMap[row.pilota] = 0
  }

  return pointsMap
}

function createDnpDisplayRow(pilota: string, posGara: number): DisplayRow {
  return {
    sourcePosGara: 1000 + posGara,
    posGara,
    pilota,
    auto: "---",
    tempoTotaleGara: "ASS-I",
    distaccoDalPrimo: "ASS-I",
    migliorGiroGara: "",
    tempoQualifica: "",
    pole: "",
  }
}

function buildDnpRaceCell(): ChampionshipRaceCell {
  return {
    position: null,
    status: "ASS-I",
    pp: false,
    gv: false,
    points: 0,
    rawText: "ass-i",
  }
}

function RaceCellStars({ pp, gv }: { pp: boolean; gv: boolean }) {
  if (!pp && !gv) return null

  return (
    <span
      style={{
        position: "absolute",
        top: -6,
        right: pp && gv ? -14 : -9,
        display: "flex",
        gap: 1,
        fontSize: 10,
        lineHeight: 1,
      }}
    >
      {pp && (
        <span
          style={{
            color: "#ffd700",
            textShadow: "0 0 6px rgba(255,215,0,0.45)",
          }}
        >
          ★
        </span>
      )}

      {gv && (
        <span
          style={{
            color: "#b67cff",
            textShadow: "0 0 6px rgba(160,90,255,0.45)",
          }}
        >
          ★
        </span>
      )}
    </span>
  )
}

const PRT_CHAMPIONSHIP_TABLE_STYLES = {
  wrapper: {
    borderRadius: 18,
    border: "1px solid rgba(255,255,255,0.10)",
    background:
      "linear-gradient(180deg, rgba(255,255,255,0.050), rgba(255,255,255,0.024))",
    padding: 16,
    display: "grid",
    gap: 14,
    boxShadow: "0 12px 34px rgba(0,0,0,0.24)",
  } satisfies React.CSSProperties,

  wrapperExport: {
    borderRadius: 22,
    border: "1px solid rgba(255,255,255,0.12)",
    background:
      "linear-gradient(180deg, rgba(255,255,255,0.055), rgba(255,255,255,0.028))",
    padding: 18,
    display: "grid",
    gap: 16,
    boxShadow: "0 16px 42px rgba(0,0,0,0.30)",
  } satisfies React.CSSProperties,

  headRow: {
    display: "flex",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 14,
    alignItems: "center",
    paddingBottom: 2,
  } satisfies React.CSSProperties,

  headRowExport: {
    display: "flex",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 16,
    alignItems: "center",
    paddingBottom: 2,
  } satisfies React.CSSProperties,

  headTitleWrap: {
    display: "grid",
    gap: 5,
  } satisfies React.CSSProperties,

  headTitleWrapExport: {
    display: "grid",
    gap: 6,
  } satisfies React.CSSProperties,

  headTitle: {
    fontWeight: 900,
    opacity: 0.98,
    fontSize: 18,
    letterSpacing: 0.25,
    lineHeight: 1.05,
    color: "#ffffff",
    textShadow: "0 0 12px rgba(255,215,0,0.08)",
  } satisfies React.CSSProperties,

  headTitleExport: {
    fontWeight: 900,
    opacity: 1,
    fontSize: 20,
    letterSpacing: 0.3,
    lineHeight: 1.05,
    color: "#ffffff",
    textShadow: "0 0 16px rgba(255,215,0,0.12)",
  } satisfies React.CSSProperties,

  headSubtitle: {
    fontSize: 12,
    opacity: 0.76,
    lineHeight: 1.35,
    color: "rgba(255,255,255,0.82)",
    letterSpacing: 0.15,
  } satisfies React.CSSProperties,

  headSubtitleExport: {
    fontSize: 13,
    opacity: 0.84,
    lineHeight: 1.4,
    color: "rgba(255,255,255,0.86)",
    letterSpacing: 0.18,
  } satisfies React.CSSProperties,

  headMeta: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 12,
    opacity: 0.92,
    padding: "9px 14px",
    borderRadius: 999,
    border: "1px solid rgba(255,255,255,0.12)",
    background:
      "linear-gradient(180deg, rgba(255,255,255,0.08), rgba(255,255,255,0.04))",
    whiteSpace: "nowrap",
    fontWeight: 900,
    letterSpacing: 0.3,
    boxShadow: "0 0 14px rgba(255,255,255,0.04)",
  } satisfies React.CSSProperties,

  headMetaExport: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 13,
    opacity: 0.96,
    padding: "10px 16px",
    borderRadius: 999,
    border: "1px solid rgba(255,255,255,0.14)",
    background:
      "linear-gradient(180deg, rgba(255,255,255,0.09), rgba(255,255,255,0.045))",
    whiteSpace: "nowrap",
    fontWeight: 900,
    letterSpacing: 0.35,
    boxShadow: "0 0 18px rgba(255,255,255,0.05)",
  } satisfies React.CSSProperties,

  tableWrap: {
    borderRadius: 13,
    border: "1px solid rgba(255,255,255,0.08)",
    overflow: "hidden",
    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.03)",
  } satisfies React.CSSProperties,

  tableWrapExport: {
  borderRadius: 15,
  border: "1px solid rgba(255,255,255,0.10)",
  overflowX: "auto",
  overflowY: "hidden",
  WebkitOverflowScrolling: "touch",
  boxShadow: "0 8px 24px rgba(0,0,0,0.20)",
} satisfies React.CSSProperties,

  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial",
    fontWeight: 400,
    letterSpacing: 0,
    textRendering: "optimizeLegibility",
    WebkitFontSmoothing: "antialiased",
    tableLayout: "fixed",
  } satisfies React.CSSProperties,

  tableExport: {
    width: "100%",
    minWidth: 1220,
    borderCollapse: "collapse",
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial",
    fontWeight: 400,
    letterSpacing: 0,
    textRendering: "optimizeLegibility",
    WebkitFontSmoothing: "antialiased",
    tableLayout: "fixed",
  } satisfies React.CSSProperties,

  thead: {
    background:
      "linear-gradient(180deg, rgba(18,22,31,0.98), rgba(8,10,15,0.98))",
    boxShadow: "inset 0 -1px 0 rgba(255,255,255,0.06)",
  } satisfies React.CSSProperties,

  theadExport: {
  position: "sticky",
  top: 0,
  zIndex: 50,
  background:
    "linear-gradient(180deg, rgba(20,24,34,0.995), rgba(10,12,18,0.995))",
  boxShadow:
    "inset 0 -1px 0 rgba(255,255,255,0.08), 0 8px 20px rgba(0,0,0,0.18)",
} satisfies React.CSSProperties,

  thBase: {
    padding: "12px 4px",
    fontSize: 12,
    textAlign: "center" as const,
    fontWeight: 900,
    opacity: 0.92,
    whiteSpace: "nowrap" as const,
    textTransform: "uppercase" as const,
    letterSpacing: 0.35,
    color: "rgba(255,255,255,0.88)",
  },

  thBaseExport: {
    padding: "13px 4px",
    fontSize: 13,
    textAlign: "center" as const,
    fontWeight: 900,
    opacity: 0.98,
    whiteSpace: "nowrap" as const,
    textTransform: "uppercase" as const,
    letterSpacing: 0.45,
    color: "rgba(255,255,255,0.94)",
  },

  tbody: {
    fontWeight: 400,
    letterSpacing: 0,
  } satisfies React.CSSProperties,

  tbodyExport: {
    fontWeight: 400,
    letterSpacing: 0,
  } satisfies React.CSSProperties,

  rowEven: {
    background:
      "linear-gradient(180deg, rgba(255,255,255,0.030), rgba(255,255,255,0.018))",
  } satisfies React.CSSProperties,

  rowOdd: {
    background:
      "linear-gradient(180deg, rgba(0,0,0,0.14), rgba(0,0,0,0.10))",
  } satisfies React.CSSProperties,

  rowEvenExport: {
    background:
      "linear-gradient(180deg, rgba(255,255,255,0.040), rgba(255,255,255,0.022))",
  } satisfies React.CSSProperties,

  rowOddExport: {
    background:
      "linear-gradient(180deg, rgba(0,0,0,0.18), rgba(0,0,0,0.12))",
  } satisfies React.CSSProperties,

  col: {
  pos: { width: 60, minWidth: 60, maxWidth: 60 },
  team: { width: 54, minWidth: 54, maxWidth: 54 },
  pilota: { width: 150, minWidth: 150 },
  gara: { width: 66, minWidth: 66, maxWidth: 66 },
  totale: { width: 70, minWidth: 70, maxWidth: 70 },
},

  posCell: {
    fontSize: 13,
    fontWeight: 800,
    color: "rgba(255,255,255,0.92)",
  } satisfies React.CSSProperties,

  posCellExport: {
    fontSize: 14,
    fontWeight: 900,
    color: "rgba(255,255,255,0.96)",
  } satisfies React.CSSProperties,

  pilotCell: {
    fontSize: 15,
    fontWeight: 900,
    color: "rgba(255,255,255,0.94)",
    letterSpacing: 0.1,
  } satisfies React.CSSProperties,

  pilotCellExport: {
    fontSize: 15,
    fontWeight: 900,
    color: "rgba(255,255,255,0.98)",
    letterSpacing: 0.12,
  } satisfies React.CSSProperties,

  garaCell: {
    whiteSpace: "nowrap" as const,
    width: 66,
    minWidth: 66,
    maxWidth: 66,
    padding: "9px 1px",
  } satisfies React.CSSProperties,

  garaCellExport: {
    whiteSpace: "nowrap" as const,
    width: 66,
    minWidth: 66,
    maxWidth: 66,
    padding: "10px 1px",
  } satisfies React.CSSProperties,

  totalCell: {
    width: 70,
    minWidth: 70,
    maxWidth: 70,
    fontWeight: 900,
    fontSize: 13,
    whiteSpace: "nowrap" as const,
    color: "rgba(255,255,255,0.96)",
  } satisfies React.CSSProperties,

  totalCellExport: {
    width: 70,
    minWidth: 70,
    maxWidth: 70,
    fontWeight: 900,
    fontSize: 14,
    whiteSpace: "nowrap" as const,
    color: "#ffffff",
    textShadow: "0 0 10px rgba(255,255,255,0.08)",
  } satisfies React.CSSProperties,

  raceCellInner: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 28,
    fontWeight: 500,
  } satisfies React.CSSProperties,

  raceCellInnerExport: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 30,
    fontWeight: 600,
  } satisfies React.CSSProperties,
}

function CompactChampionshipPill({
  left,
  variant,
  exporting = false,
}: {
  left: string
  variant: "orange" | "teal" | "fuchsia" | "dsq" | "dnp" | "absenceRed"
  exporting?: boolean
}) {
  const styles: Record<typeof variant, React.CSSProperties> = {
    orange: {
      background: "linear-gradient(180deg, rgba(255,165,0,0.95), rgba(255,140,0,0.85))",
      border: "1px solid rgba(255,165,0,0.55)",
      boxShadow: "0 0 18px rgba(255,165,0,0.18)",
    },
    teal: {
      background: "linear-gradient(180deg, rgba(64,224,208,0.95), rgba(32,200,185,0.85))",
      border: "1px solid rgba(64,224,208,0.55)",
      boxShadow: "0 0 18px rgba(64,224,208,0.16)",
    },
    fuchsia: {
      background: "linear-gradient(180deg, rgba(255,0,128,0.95), rgba(220,0,110,0.85))",
      border: "1px solid rgba(255,0,128,0.55)",
      boxShadow: "0 0 18px rgba(255,0,128,0.18)",
    },
    absenceRed: {
  background: "linear-gradient(180deg, rgba(220,53,69,0.95), rgba(190,40,55,0.85))",
  border: "1px solid rgba(220,53,69,0.60)",
  boxShadow: "0 0 18px rgba(220,53,69,0.24)",
},
    dsq: {
      background: "linear-gradient(180deg, rgba(255,0,255,0.95), rgba(200,0,200,0.85))",
      border: "1px solid rgba(255,0,255,0.60)",
      boxShadow: "0 0 20px rgba(255,0,255,0.22)",
    },
    dnp: {
      background: "linear-gradient(180deg, rgba(170,255,170,0.95), rgba(120,235,160,0.88))",
      border: "1px solid rgba(170,255,170,0.58)",
      boxShadow: "0 0 18px rgba(170,255,170,0.18)",
    },
  }

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        boxSizing: "border-box",

        minWidth: 44,
        height: 31,
        padding: "0 9px",

        transform: "none",
        transformOrigin: "center",

        borderRadius: 14,

        fontSize: 10,
        fontWeight: 600,
        letterSpacing: 0.2,
        textTransform: "uppercase",

        whiteSpace: "nowrap",
        lineHeight: 1,
        color:
  variant === "fuchsia" || variant === "dsq"
    ? "#ffffff"
    : "rgba(0,0,0,0.92)",
        fontFamily: "Arial, Helvetica, sans-serif",
        verticalAlign: "middle",

        ...styles[variant],
      }}
    >
      {left}
    </span>
  )
}

function CompactChampionshipPositionBadge({
  value,
  exporting = false,
}: {
  value: string
  exporting?: boolean
}) {
  const numeric = Number(value.replace("°", ""))
  const isP1 = numeric === 1
  const isP2 = numeric === 2
  const isP3 = numeric === 3
  const isPodium = isP1 || isP2 || isP3

  const podiumBg = isP1
    ? "linear-gradient(180deg, rgba(255,215,0,1), rgba(255,200,0,0.94))"
    : isP2
      ? "linear-gradient(180deg, rgba(230,230,230,0.98), rgba(185,185,185,0.94))"
      : "linear-gradient(180deg, rgba(205,127,50,0.98), rgba(168,102,38,0.94))"

  const podiumBorder = isP1
    ? "1px solid rgba(255,215,0,0.58)"
    : isP2
      ? "1px solid rgba(220,220,220,0.46)"
      : "1px solid rgba(205,127,50,0.48)"

  const podiumGlow = isP1
    ? exporting
      ? "0 0 20px rgba(255,215,0,0.32)"
      : "0 0 14px rgba(255,215,0,0.20)"
    : isP2
      ? exporting
        ? "0 0 16px rgba(220,220,220,0.24)"
        : "0 0 12px rgba(220,220,220,0.14)"
      : exporting
        ? "0 0 16px rgba(205,127,50,0.24)"
        : "0 0 12px rgba(205,127,50,0.14)"

  if (isPodium) {
    return (
      <span
        style={{
          position: "relative",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          boxSizing: "border-box",
          minWidth: exporting ? 40 : 38,
          height: exporting ? 25 : 24,
          padding: exporting ? "0 11px" : "0 10px",
          borderRadius: 999,
          background: podiumBg,
          border: podiumBorder,
          boxShadow: podiumGlow,
          color: "rgba(0,0,0,0.95)",
          fontWeight: exporting ? 800 : 700,
          fontSize: exporting ? 13 : 12,
          lineHeight: 1,
          transform: "translateY(-1px)",
          whiteSpace: "nowrap",
          fontFamily:
            "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial",
          letterSpacing: 0.1,
        }}
      >
        <span>{value}</span>
      </span>
    )
  }

  return (
    <span
      style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        boxSizing: "border-box",
        minWidth: exporting ? 40 : 38,
        height: exporting ? 24 : 23,
        padding: exporting ? "0 11px" : "0 10px",
        borderRadius: 999,
        border: "1px solid rgba(255,255,255,0.20)",
        background: exporting
          ? "linear-gradient(180deg, rgba(255,255,255,0.045), rgba(255,255,255,0.015))"
          : "linear-gradient(180deg, rgba(255,255,255,0.03), rgba(255,255,255,0.01))",
        boxShadow: exporting
          ? "inset 0 1px 0 rgba(255,255,255,0.04), 0 0 10px rgba(255,255,255,0.04)"
          : "none",
        color: exporting ? "#ffffff" : "#ecfff5",
        fontWeight: exporting ? 200 : 100,
        fontSize: exporting ? 16 : 15,
        fontFamily:
          "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
        letterSpacing: 0.1,
        textShadow: exporting
          ? "0 0 8px rgba(255,255,255,0.08)"
          : "0 0 8px rgba(64,224,208,0.10)",
        whiteSpace: "nowrap",
      }}
    >
      <span>{value}</span>
    </span>
  )
}

function ChampionshipStars({
  pp,
  gv,
  exporting = false,
}: {
  pp: boolean
  gv: boolean
  exporting?: boolean
}) {
  if (!pp && !gv) return null

  return (
    <span
      style={{
        position: "absolute",
        top: exporting ? -6 : -5,
        right: pp && gv
          ? (exporting ? -13 : -12)
          : (exporting ? -8 : -7),
        display: "flex",
        gap: exporting ? 2 : 1,
        fontSize: exporting ? 11 : 9,
        lineHeight: 1,
        pointerEvents: "none",
      }}
    >
      {pp && (
        <span
          style={{
            color: "#ffd700",
            textShadow: exporting
              ? "0 0 8px rgba(255,215,0,0.55)"
              : "0 0 6px rgba(255,215,0,0.45)",
          }}
        >
          ★
        </span>
      )}

      {gv && (
        <span
          style={{
            color: "#b67cff",
            textShadow: exporting
              ? "0 0 8px rgba(160,90,255,0.55)"
              : "0 0 6px rgba(160,90,255,0.45)",
          }}
        >
          ★
        </span>
      )}
    </span>
  )
}

function renderMovementWrapper(
  content: React.ReactNode,
  specialMovement: "promote" | "relegate" | null,
  exporting = false
) {
  return (
    <span
      style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        verticalAlign: "middle",
        lineHeight: 0,
        overflow: "visible",
      }}
    >
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          lineHeight: 1,
        }}
      >
        {content}
      </span>

      {specialMovement === "promote" && (
        <span
          style={{
            position: "absolute",
            bottom: exporting ? -11 : -10,
            right: exporting ? -8 : -7,
            fontSize: exporting ? 20 : 18,
            lineHeight: 1,
            color: "#22c55e",
            fontWeight: 900,
            textShadow: "0 0 8px rgba(34,197,94,0.45)",
            pointerEvents: "none",
          }}
          title="Promosso dopo questa gara"
        >
          ▲
        </span>
      )}

      {specialMovement === "relegate" && (
        <span
          style={{
            position: "absolute",
            bottom: exporting ? -11 : -10,
            right: exporting ? -8 : -7,
            fontSize: exporting ? 20 : 18,
            lineHeight: 1,
            color: "#ef4444",
            fontWeight: 900,
            textShadow: "0 0 8px rgba(239,68,68,0.45)",
            pointerEvents: "none",
          }}
          title="Retrocesso dopo questa gara"
        >
          ▼
        </span>
      )}
    </span>
  )
}

function renderChampionshipRaceCell(
  cell: ChampionshipRaceCell | null,
  exporting = false
) {
  if (!cell) return null

  const position = cell.position ?? null
  const status = cell.status ?? null
  const specialMovement = cell.specialMovement ?? null

  const allowStarsOnStatus = false
  const pp = allowStarsOnStatus ? (cell.pp ?? false) : false
  const gv = allowStarsOnStatus ? (cell.gv ?? false) : false

  function wrapWithOptionalStars(content: React.ReactNode) {
    return renderMovementWrapper(
      <span
        style={{
          position: "relative",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {content}
        {(pp || gv) ? (
          <ChampionshipStars pp={pp} gv={gv} exporting={exporting} />
        ) : null}
      </span>,
      specialMovement,
      exporting
    )
  }

  if (
  status === "NC" ||
  status === "DNF" ||
  status === "DNF-I" ||
  status === "DNFV"
) {
  return renderMovementWrapper(
    <CompactChampionshipPill
      left="NC"
      variant="teal"
      exporting={exporting}
    />,
    specialMovement,
    exporting
  )
}

  if (status === "BOX") {
    return renderMovementWrapper(
      <CompactChampionshipPill
        left="BOX"
        variant="fuchsia"
        exporting={exporting}
      />,
      specialMovement,
      exporting
    )
  }

  if (status === "DSQ") {
    return renderMovementWrapper(
      <CompactChampionshipPill
        left="DSQ"
        variant="dsq"
        exporting={exporting}
      />,
      specialMovement,
      exporting
    )
  }

  if (status === "ASS-I") {
  return renderMovementWrapper(
    <CompactChampionshipPill
      left="A"
      variant="absenceRed"
      exporting={exporting}
    />,
    specialMovement,
    exporting
  )
}

if (status === "ASS-G") {
  return renderMovementWrapper(
    <CompactChampionshipPill
      left="A"
      variant="orange"
      exporting={exporting}
    />,
    specialMovement,
    exporting
  )
}

if (status === "DNP") {
  return renderMovementWrapper(
    <CompactChampionshipPill
      left="A"
      variant="absenceRed"
      exporting={exporting}
    />,
    specialMovement,
    exporting
  )
}

  if (status === "DOPPIATO") {
    return renderMovementWrapper(
      <CompactChampionshipPill
        left="DOPPIATO"
        variant="orange"
        exporting={exporting}
      />,
      specialMovement,
      exporting
    )
  }

  if (position && position > 0) {
    return renderMovementWrapper(
      <span
        style={{
          position: "relative",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <CompactChampionshipPositionBadge
          value={`${position}°`}
          exporting={exporting}
        />
        <ChampionshipStars
          pp={cell.pp ?? false}
          gv={cell.gv ?? false}
          exporting={exporting}
        />
      </span>,
      specialMovement,
      exporting
    )
  }

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        boxSizing: "border-box",
        minWidth: exporting ? 34 : 30,
        height: exporting ? 22 : 20,
        padding: exporting ? "0 8px" : "0 7px",
        borderRadius: 999,
        border: "1px solid rgba(255,255,255,0.10)",
        background: "rgba(255,255,255,0.04)",
        color: "rgba(255,255,255,0.42)",
        fontWeight: 800,
        fontSize: exporting ? 12 : 11,
        lineHeight: 1,
        whiteSpace: "nowrap",
      }}
    >
      -
    </span>
  )
}

function ChampionshipHtmlLegend() {
  const rowStyle: React.CSSProperties = {
    display: "grid",
    gridTemplateColumns: "140px 1fr",
    gap: 14,
    alignItems: "center",
    padding: "10px 0",
    borderBottom: "1px solid rgba(255,255,255,0.06)",
  }

  const textStyle: React.CSSProperties = {
    fontSize: 13,
    lineHeight: 1.45,
    color: "rgba(255,255,255,0.82)",
  }

  const badgeWrapStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-start",
    minHeight: 32,
  }

  const promoArrowSize = 20
  const relegateArrowSize = 20
  const poleStarSize = 18
  const bestLapStarSize = 18

  return (
    <div
      data-html-legend="true"
      style={{
        display: "flex",
        justifyContent: "flex-start",
        width: "100%",
      }}
    >
      <details
        style={{
          width: "100%",
          maxWidth: 660,
          borderRadius: 16,
          border: "1px solid rgba(255,255,255,0.10)",
          background: "rgba(255,255,255,0.04)",
          boxShadow: "0 10px 30px rgba(0,0,0,0.22)",
          overflow: "hidden",
        }}
      >
        <summary
          style={{
            listStyle: "none",
            cursor: "pointer",
            padding: "14px 16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            fontSize: 13,
            fontWeight: 900,
            letterSpacing: 0.4,
            textTransform: "uppercase",
            color: "white",
            background:
              "linear-gradient(180deg, rgba(255,255,255,0.06), rgba(255,255,255,0.03))",
            userSelect: "none",
          }}
        >
          <span>Mostra legenda</span>
          <span style={{ opacity: 0.72, fontSize: 11 }}>Tap / Click</span>
        </summary>

        <div
          style={{
            padding: 16,
            display: "grid",
            gap: 4,
          }}
        >
          <div
            style={{
              fontSize: 12,
              fontWeight: 900,
              letterSpacing: 0.35,
              textTransform: "uppercase",
              opacity: 0.88,
              marginBottom: 4,
            }}
          >
            Legenda stati classifica
          </div>

          <div style={rowStyle}>
  <div style={badgeWrapStyle}>
    <CompactChampionshipPill left="A" variant="absenceRed" exporting={true} />
  </div>
  <div style={textStyle}>Assenza ingiustificata.</div>
</div>

<div style={rowStyle}>
  <div style={badgeWrapStyle}>
    <CompactChampionshipPill left="A" variant="orange" exporting={true} />
  </div>
  <div style={textStyle}>Assenza giustificata.</div>
</div>

<div style={rowStyle}>
  <div style={badgeWrapStyle}>
    <CompactChampionshipPill left="NC" variant="teal" exporting={true} />
  </div>
  <div style={textStyle}>Non classificato.</div>
</div>

          <div style={rowStyle}>
            <div style={badgeWrapStyle}>
              <CompactChampionshipPill left="BOX" variant="fuchsia" exporting={true} />
            </div>
            <div style={textStyle}>Pilota rientrato ai box / non classificato in pista.</div>
          </div>

          <div style={rowStyle}>
            <div style={badgeWrapStyle}>
              <CompactChampionshipPill left="DSQ" variant="dsq" exporting={true} />
            </div>
            <div style={textStyle}>Squalifica.</div>
          </div>

          <div style={rowStyle}>
            <div style={badgeWrapStyle}>
              <CompactChampionshipPill left="DOPPIATO" variant="orange" exporting={true} />
            </div>
            <div style={textStyle}>Pilota con uno o più giri di ritardo.</div>
          </div>

          <div style={rowStyle}>
            <div style={badgeWrapStyle}>
              <span
                style={{
                  fontSize: promoArrowSize,
                  fontWeight: 900,
                  lineHeight: 1,
                  color: "#22c55e",
                  textShadow: "0 0 8px rgba(34,197,94,0.45)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  minWidth: 28,
                }}
              >
                ▲
              </span>
            </div>
            <div style={textStyle}>Promozione.</div>
          </div>

          <div style={rowStyle}>
            <div style={badgeWrapStyle}>
              <span
                style={{
                  fontSize: relegateArrowSize,
                  fontWeight: 900,
                  lineHeight: 1,
                  color: "#ef4444",
                  textShadow: "0 0 8px rgba(239,68,68,0.45)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  minWidth: 28,
                }}
              >
                ▼
              </span>
            </div>
            <div style={textStyle}>Retrocessione.</div>
          </div>

          <div style={rowStyle}>
            <div style={badgeWrapStyle}>
              <span
                style={{
                  fontSize: poleStarSize,
                  fontWeight: 900,
                  lineHeight: 1,
                  color: "#facc15",
                  textShadow: "0 0 8px rgba(250,204,21,0.45)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  minWidth: 28,
                }}
              >
                ★
              </span>
            </div>
            <div style={textStyle}>Pole position.</div>
          </div>

          <div style={rowStyle}>
            <div style={badgeWrapStyle}>
              <span
                style={{
                  fontSize: bestLapStarSize,
                  fontWeight: 900,
                  lineHeight: 1,
                  color: "#a855f7",
                  textShadow: "0 0 8px rgba(168,85,247,0.45)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  minWidth: 28,
                }}
              >
                ★
              </span>
            </div>
            <div style={textStyle}>Giro veloce.</div>
          </div>
        </div>
      </details>
    </div>
  )
}

function renderExactRaceResultBadge({
  position,
  status,
  pp,
  gv,
  exporting = false,
}: {
  position?: number | null
  status?: ChampionshipCellStatus | null
  pp?: boolean
  gv?: boolean
  exporting?: boolean
}) {
  return (
    <RaceResultChip
      position={position ?? null}
      status={status ?? null}
      pp={pp ?? false}
      gv={gv ?? false}
      exporting={exporting}
    />
  )
}



function ChampionshipMovementPill({
  type,
}: {
  type: "promote" | "relegate"
}) {
  const isPromotion = type === "promote"
  const color = isPromotion ? "#39ff88" : "#ff4d60"
  const rgb = isPromotion ? "57,255,136" : "255,77,96"

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 5,
        minWidth: 116,
        height: 27,
        boxSizing: "border-box",
        padding: "0 9px",
        borderRadius: 999,
        border: "2px solid rgba(245,250,255,0.95)",
        background: `linear-gradient(180deg, rgba(${rgb},0.23) 0%, rgba(${rgb},0.07) 100%)`,
        boxShadow: `
          0 0 8px rgba(${rgb},0.50),
          0 0 18px rgba(${rgb},0.28),
          inset 0 0 9px rgba(${rgb},0.15)
        `,
        color,
        fontSize: 10,
        fontWeight: 900,
        letterSpacing: 0.3,
        lineHeight: 1,
        whiteSpace: "nowrap",
        textShadow: `0 0 7px rgba(${rgb},0.65)`,
      }}
    >
      <span
        style={{
          fontSize: 15,
          fontWeight: 900,
          lineHeight: 1,
          color,
          textShadow: `
            0 0 5px rgba(${rgb},0.95),
            0 0 12px rgba(${rgb},0.70)
          `,
        }}
      >
        {isPromotion ? "▲" : "▼"}
      </span>
      {isPromotion ? "PROMOSSO" : "RETROCESSO"}
    </span>
  )
}



function ChampionshipTableBlock({
  selectedLeague,
  currentRace,
  championshipRacesIncludedLabel,
    driverChampionshipByLeague,
  exporting = false,
}: {
  selectedLeague: ChampionshipLeagueKey
  currentRace: number
  championshipRacesIncludedLabel: string
  driverChampionshipByLeague: Record<ChampionshipLeagueKey, DriverChampionshipRow[]>
  exporting?: boolean
}) {
  const leagueRows = driverChampionshipByLeague[selectedLeague] || []

if (leagueRows.length === 0) return null

const hasChampionshipResults = leagueRows.some(
  (driver) => Object.keys(driver.raceResults).length > 0
)

const s = PRT_CHAMPIONSHIP_TABLE_STYLES


const sameChampionshipPosition = (
  a: DriverChampionshipRow,
  b: DriverChampionshipRow
) => {
  if (a.totalPoints !== b.totalPoints) return false
  if (currentRace !== 5) return true

  for (let position = 1; position <= 14; position++) {
    let aCount = 0
    let bCount = 0

    for (let race = 1; race <= 5; race++) {
      if (a.raceResults[race]?.position === position) aCount++
      if (b.raceResults[race]?.position === position) bCount++
    }

    if (aCount !== bCount) return false
  }

  const bonusTotal = (driver: DriverChampionshipRow) =>
    Array.from({ length: 5 }, (_, i) => driver.raceResults[i + 1])
      .reduce(
        (total, result) =>
          total + (result?.pp ? 1 : 0) + (result?.gv ? 1 : 0),
        0
      )

  return bonusTotal(a) === bonusTotal(b)
}

const tieGroups = leagueRows.map((driver, index) => {
  const previous = leagueRows[index - 1]
  const next = leagueRows[index + 1]

  const tiedWithPrevious =
    !!previous && sameChampionshipPosition(previous, driver)

  const tiedWithNext =
    !!next && sameChampionshipPosition(driver, next)

  return {
    isTied: tiedWithPrevious || tiedWithNext,
    isFirst: !tiedWithPrevious && tiedWithNext,
    isLast: tiedWithPrevious && !tiedWithNext,
  }
})


  const championshipCircuits: Record<
  number,
  { name: string; flagSrc: string; isLogo?: boolean }
> = {
  1: { name: "Red Bull Ring", flagSrc: "/flags/at.png" },
  2: { name: "Watkins Glen", flagSrc: "/flags/us.png" },
  3: { name: "Suzuka Circuit", flagSrc: "/flags/jp.png" },
  4: { name: "Autopolis", flagSrc: "/flags/jp.png" },
  5: { name: "Nürburgring GP", flagSrc: "/flags/de.png" },
}

  function renderRaceHeaderCell(raceNumber: number) {
    const circuit = championshipCircuits[raceNumber]

    return (
      <div
        style={{
          display: "grid",
          justifyItems: "center",
          alignItems: "start",
          gap: exporting ? 7 : 3,
          lineHeight: 1,
          width: "100%",
        }}
      >
        <div
          style={{
            width: exporting ? 62 : "auto",
            textAlign: "center",
            fontWeight: 900,
            fontSize: exporting ? 12 : 11,
            letterSpacing: 0.2,
            whiteSpace: "nowrap",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {exporting ? `Gara ${raceNumber}` : `G${raceNumber}`}
        </div>

        <img
          src={circuit?.flagSrc || "/flags/it.png"}
          alt={circuit?.name || `G${raceNumber}`}
          style={{
            width: exporting ? 38 : 16,
            height: exporting ? 22 : 10,
            objectFit: "cover",
            borderRadius: 2,
            border: "none",
            display: "block",
            transform: exporting ? "scale(1.25)" : "none",
          }}
        />
      </div>
    )
  }

  return (
    <div style={exporting ? s.wrapperExport : s.wrapper}>
      <div
        ref={championshipExportBannerRef}
        style={{
          ...s.headRow,
          ...(exporting ? s.headRowExport : {}),
        }}
      >
        <div
          style={{
            ...s.headTitleWrap,
            ...(exporting ? s.headTitleWrapExport : {}),
          }}
        >
          <div
            style={{
              ...s.headTitle,
              ...(exporting ? s.headTitleExport : {}),
            }}
          >
            Classifica Generale Piloti
          </div>

          {isMovementRound(currentRace) && !exporting ? (
  <div
    style={{
      fontSize: 12,
      opacity: 0.76,
      lineHeight: 1.4,
      color: "rgba(255,255,255,0.82)",
    }}
  >
    La classifica generale riflette gli eventuali cambi Rank stabiliti dalla Direzione Gara.
  </div>
) : null}
        </div>

                <div
          style={{
            ...s.headMeta,
            ...(exporting ? s.headMetaExport : {}),
          }}
        >
          Lega {selectedLeague} • {leagueRows.length} piloti
        </div>
      </div>

      <div
  className="mobile-scroll-arrow"
  aria-hidden="true"
>
  ❯
</div>

      <div
        ref={exporting ? championshipExportTableRef : undefined}
        style={{
          ...s.tableWrap,
          ...(exporting ? s.tableWrapExport : {}),
        }}
      >

        <table
  className="absolute-standings-table"
  style={{
    ...(exporting ? s.tableExport : s.table),
  }}
>
          <thead
            style={{
              ...(exporting ? s.theadExport : s.thead),
            }}
          >
            <tr>
              <th
                style={{
                  ...(exporting ? s.thBaseExport : s.thBase),
                  textAlign: "center",
                  ...s.col.pos,
                }}
              >
                Pos
              </th>

                            <th
                style={{
                  ...(exporting ? s.thBaseExport : s.thBase),
                  textAlign: "center",
                  ...s.col.team,
                }}
              >
                Team
              </th>

              <th
                style={{
                  ...(exporting ? s.thBaseExport : s.thBase),
                  textAlign: "left",
                  ...s.col.pilota,
                }}
              >
                Pilota
              </th>

              
{currentRace === 5 && (
  <th
    style={{
      ...(exporting ? s.thBaseExport : s.thBase),
      width: 112,
      minWidth: 112,
      maxWidth: 112,
      textAlign: "center",
      whiteSpace: "nowrap",
      fontSize: 10,
    }}
  >
    PROMO / RETRO UNION 2027
  </th>
)}

              
              <th
                style={{
                  ...(exporting ? s.thBaseExport : s.thBase),
                  ...s.col.totale,
                }}
              >
                Punti
              </th>

              <th
                style={{
                  ...(exporting ? s.thBaseExport : s.thBase),
                  ...s.col.gara,
                  paddingTop: exporting ? 10 : 8,
                  paddingBottom: exporting ? 10 : 8,
                }}
              >
                {renderRaceHeaderCell(1)}
              </th>

              <th
                style={{
                  ...(exporting ? s.thBaseExport : s.thBase),
                  ...s.col.gara,
                  paddingTop: exporting ? 10 : 8,
                  paddingBottom: exporting ? 10 : 8,
                }}
              >
                {renderRaceHeaderCell(2)}
              </th>

              {Array.from({ length: 3 }).map((_, i) => {
  const raceNumber = i + 3
  return (
    <th
      key={`head-g-${raceNumber}`}
      style={{
        ...(exporting ? s.thBaseExport : s.thBase),
        ...s.col.gara,
        paddingTop: exporting ? 10 : 8,
        paddingBottom: exporting ? 10 : 8,
      }}
    >
      {renderRaceHeaderCell(raceNumber)}
    </th>
  )
})}
            </tr>
          </thead>

          <tbody
            style={{
              ...(exporting ? s.tbodyExport : s.tbody),
            }}
          >
            {leagueRows.map((driver, index) => {
  const tie = tieGroups[index]
  
const tieStartIndex = tie.isTied
  ? leagueRows.findIndex(
      (row, i) =>
        i <= index &&
        sameChampionshipPosition(row, driver) &&
        (i === 0 ||
          !sameChampionshipPosition(leagueRows[i - 1], driver))
    )
  : index


const tieColor =
  tieStartIndex === 0 ? "#FFD700" :
  tieStartIndex === 1 ? "#E5F5FF" :
  tieStartIndex === 2 ? "#CD8A52" :
  "#FFFFFF"

  return (
                <tr
                  key={`${driver.pilota}-${index}`}
                  style={{
                    ...(index % 2 === 0
                      ? exporting
                        ? s.rowEvenExport
                        : s.rowEven
                      : exporting
                        ? s.rowOddExport
                        : s.rowOdd),

                    ...(index === 0
                      ? {
                          background:
                            "linear-gradient(90deg, rgba(255,215,0,0.10), rgba(0,0,0,0.25))",
                          boxShadow: "inset 0 0 18px rgba(255,215,0,0.10)",
                        }
                      : index === 1
                        ? {
                            background:
                              "linear-gradient(90deg, rgba(220,220,220,0.08), rgba(0,0,0,0.25))",
                            boxShadow: "inset 0 0 14px rgba(220,220,220,0.08)",
                          }
                        : index === 2
                          ? {
                              background:
                                "linear-gradient(90deg, rgba(205,127,50,0.08), rgba(0,0,0,0.25))",
                              boxShadow: "inset 0 0 14px rgba(205,127,50,0.08)",
                            }
                          : {}),
                  }}
                >
                  <TableCell
  align="center"
  style={{
    ...s.col.pos,
    ...(exporting ? s.posCellExport : s.posCell),
    textAlign: "center",
    position: "relative",
  }}
>
  <div style={{ display: "flex", justifyContent: "center" }}>
    {(!tie.isTied || tie.isFirst) &&
  (hasChampionshipResults ? (
    index < 3 ? (
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: 34,
          height: 28,
          fontSize: 16,
          fontWeight: 900,
          lineHeight: 1,
          fontFamily:
            "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
          color:
            index === 0
              ? "#FFD700"
              : index === 1
                ? "#E5F5FF"
                : "#CD8A52",
          textShadow:
  index === 0
    ? "0 0 4px #FFD700, 0 0 10px #FFD700, 0 0 22px rgba(255,215,0,0.85), 0 0 35px rgba(255,215,0,0.4)"
    : index === 1
      ? "0 0 4px #FFFFFF, 0 0 10px #DDF5FF, 0 0 22px rgba(170,225,255,0.85), 0 0 35px rgba(170,225,255,0.4)"
      : "0 0 4px #EAB17A, 0 0 10px #CD8A52, 0 0 22px rgba(205,138,82,0.85), 0 0 35px rgba(205,138,82,0.4)",
        }}
      >
        {index + 1}
      </span>
    ) : (
      <span
  style={{
    display: "inline-flex",
    borderRadius: 12,
    boxShadow: tie.isTied
      ? "0 0 5px rgba(255,255,255,0.22)"
      : "none",
  }}
>
  <PosBadge pos={index + 1} />
</span>
    )
  ) : (
    <span
      style={{
        fontSize: 12,
        fontWeight: 900,
        fontFamily:
          "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
        opacity: 0.9,
      }}
    >
      {index + 1}
    </span>
  ))}
</div>

  {/* Filo colorato nei posti condivisi */}
{tie.isTied && !tie.isFirst && (
  <>
    <span
      style={{
        position: "absolute",
        left: "50%",
        top: 0,
        bottom: 0,
        width: 1,
        background: `repeating-linear-gradient(
          to bottom,
          ${tieColor} 0px,
          ${tieColor} 3px,
          transparent 3px,
          transparent 9px
        )`,
        boxShadow: `0 0 7px ${tieColor}`,
        pointerEvents: "none",
      }}
    />

    <span
      style={{
        position: "absolute",
        left: "50%",
        top: "50%",
        width: 4,
        height: 4,
        borderRadius: "50%",
        background: tieColor,
        boxShadow: `0 0 7px ${tieColor}`,
        transform: "translate(-38%, -50%)",
        pointerEvents: "none",
      }}
    />
  </>
)}

{/* Lama esterna oro glow */}
{tie.isTied && (
  <span
    style={{
      position: "absolute",
      right: -5,
      top: tie.isFirst ? "25%" : -1,
bottom: tie.isLast ? "25%" : -1,
width: 1.5,
background: "#FFD700",
boxShadow:
  "0 0 2px #FFF3A0, " +
  "0 0 5px rgba(255,215,0,0.75), " +
  "0 0 10px rgba(255,215,0,0.35)",
      pointerEvents: "none",
    }}
  />
)}
</TableCell>

                                    <TableCell
                    align="center"
                    style={{
                      ...s.col.team,
                      fontSize: exporting ? 12 : 11,
                      fontWeight: 800,
                      whiteSpace: "nowrap",
                    }}
                  >
                                        <span
                      style={{
                        display: "inline-block",
                        minWidth: 42,
                        padding: "2px 6px",
                        borderRadius: 6,
                        border: "1.5px solid rgba(255,215,0,0.72)",
background: "rgba(255,215,0,0.10)",
boxShadow: "0 0 6px rgba(255,215,0,0.22)",
                        color: "white",
                        fontSize: 10,
                        fontWeight: 900,
                        textAlign: "center",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {driverTeamOverrides[driver.pilota] ||
                        getUnionDriverTeamCode(driver.pilota) ||
                        "—"}
                    </span>
                  </TableCell>

                  <TableCell
                    align="left"
                    style={{
                      ...s.col.pilota,
                      ...(exporting ? s.pilotCellExport : s.pilotCell),
                      fontWeight: exporting ? 700 : 600,

                      ...(index === 0
                        ? { textShadow: "0 0 10px rgba(255,215,0,0.35)" }
                        : index === 1
                          ? { textShadow: "0 0 8px rgba(220,220,220,0.30)" }
                          : index === 2
                            ? { textShadow: "0 0 8px rgba(205,127,50,0.30)" }
                            : {}),
                    }}
                  >
                    {driver.pilota}
                  </TableCell>


{currentRace === 5 && (
  <TableCell
    align="center"
    style={{
      width: 112,
      minWidth: 112,
      maxWidth: 112,
      padding: "2px 3px",
      textAlign: "center",
      verticalAlign: "middle",
      whiteSpace: "nowrap",
    }}
  >
    {selectedLeague !== "STAR" && index < 10 ? (
      <ChampionshipMovementPill type="promote" />
    ) : selectedLeague !== "AMA" &&
      index >= leagueRows.length - 10 ? (
      <ChampionshipMovementPill type="relegate" />
    ) : null}
  </TableCell>
)}


                  <TableCell
                    align="center"
                    style={{
  ...s.col.totale,
  ...(exporting ? s.totalCellExport : s.totalCell),
  fontWeight: exporting ? 800 : 700,
  fontSize: exporting ? 16 : 16,
  position: "relative",
}}
                  >
                    {driver.totalPoints}
                    <div
  style={{
    position: "absolute",
    top: "-6%",
    right: 0,
    width: 2,
    height: "112%",
    borderRadius: 2,
    background:
      "linear-gradient(180deg, rgba(255,215,0,0), rgba(255,215,0,0.9), rgba(255,215,0,0))",
    boxShadow:
      "0 0 10px rgba(255,215,0,0.6), 0 0 18px rgba(255,215,0,0.3)",
    pointerEvents: "none",
  }}
/>
                  </TableCell>

                  <TableCell
  align="center"
  style={{
    ...(exporting ? s.garaCellExport : s.garaCell),
  }}
>
  {hasChampionshipResults && 1 <= currentRace ? (
  <span
    style={{
      ...(exporting ? s.raceCellInnerExport : s.raceCellInner),
      fontWeight: exporting ? 700 : 600,
    }}
  >
    {renderChampionshipRaceCell(driver.raceResults[1] ?? null, exporting)}
  </span>
) : (
  "-"
)}
</TableCell>

<TableCell
  align="center"
  style={{
    ...(exporting ? s.garaCellExport : s.garaCell),
  }}
>
  {2 <= currentRace ? (
    <span
      style={{
        ...(exporting ? s.raceCellInnerExport : s.raceCellInner),
        fontWeight: exporting ? 700 : 600,
      }}
    >
      {renderChampionshipRaceCell(driver.raceResults[2] ?? null, exporting)}
    </span>
  ) : (
    "-"
  )}
</TableCell>

                  {Array.from({ length: 3 }).map((_, i) => {
                    const raceNumber = i + 3
                    const cell = driver.raceResults[raceNumber] ?? null

                    return (
                      <TableCell
                        key={`r-${raceNumber}-${index}`}
                        align="center"
                        style={{
                          ...(exporting ? s.garaCellExport : s.garaCell),
                        }}
                      >
                        {raceNumber <= currentRace ? (
                          <span
                            style={{
                              ...(exporting ? s.raceCellInnerExport : s.raceCellInner),
                              fontWeight: exporting ? 700 : 600,
                            }}
                          >
                            {renderChampionshipRaceCell(cell, exporting)}
                          </span>
                        ) : (
                          "-"
                        )}
                      </TableCell>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

  const previewRows = useMemo<DisplayRow[]>(() => {
    const csvRows = parseCsvRows(csv)
console.log(
  "🔵 UNION DEBUG ROWS",
  rows.map((r) => ({
    pos: r.posGara,
    pilota: r.pilota,
    auto: r.auto,
    distacco: r.distaccoDalPrimo,
    bestLap: r.migliorGiroGara,
  }))
)

console.log(
  "🟣 UNION DEBUG CSV",
  csvRows.map((r) => ({
    pos: r.posGara,
    pilota: r.pilota,
    auto: r.auto,
    distacco: r.distaccoDalPrimo,
    bestLap: r.migliorGiroGara,
  }))
)
    if (csvRows.length === 0) {
      return rows.map((r) => ({
        ...r,
        sourcePosGara: r.posGara,
      }))
    }

    const byPilot = new Map<string, ExtractRow>()
    const byPos = new Map<number, ExtractRow>()

    for (const r of csvRows) {
      byPilot.set(normalizePilot(r.pilota), r)
      byPos.set(r.posGara, r)
    }

    if (rows.length === 0) {
      return csvRows.map((r) => ({
        ...r,
        sourcePosGara: r.posGara,
      }))
    }

    return rows.map((r) => {
      const fromPilot = byPilot.get(normalizePilot(r.pilota))
      const fromPos = byPos.get(r.posGara)
      const merged = fromPilot || fromPos

      if (!merged) {
        return {
          ...r,
          sourcePosGara: r.posGara,
        }
      }

      return {
        ...r,
        sourcePosGara: r.posGara,
        posGara: merged.posGara || r.posGara,
        pilota:
  currentRace === 3 &&
  selectedLeague === "PRO GOLD" &&
  selectedLobby === "A24"
    ? r.pilota || merged.pilota
    : merged.pilota || r.pilota,
        auto: merged.auto || r.auto,
        tempoTotaleGara: merged.tempoTotaleGara || r.tempoTotaleGara,
        distaccoDalPrimo: merged.distaccoDalPrimo || r.distaccoDalPrimo,
        migliorGiroGara: merged.migliorGiroGara || r.migliorGiroGara,
        tempoQualifica: merged.tempoQualifica || r.tempoQualifica,
        pole: merged.pole || r.pole,
      }
    })
  }, [rows, csv, currentRace, selectedLeague, selectedLobby])

  const hasExtractedRaceData = useMemo(() => {
  return previewRows.length > 0
}, [previewRows])

  const leagueDriverResolution = useMemo(() => {
  const officialLeaguePilots = [
  ...(
    expectedLobbyDrivers.length > 0
      ? expectedLobbyDrivers
      : (workbenchDriverLeagueMap[selectedLeague] || [])
  ),
]
  .map((name) => String(name || "").trim())
  .filter(Boolean)
  .filter((pilot, index, array) => {
    const normalized = normalizeDriverNameForChampionship(pilot)

    return (
      array.findIndex(
        (item) =>
          normalizeDriverNameForChampionship(item) === normalized
      ) === index
    )
  })

  const aliasMapForLeague = driverAliasMap[selectedLeague] || {}
  const correctedDriverIdsForLeague = Object.entries(driverIdCorrections)
  .filter(([key]) => key.startsWith(`${selectedLeague}:`))
  .reduce<Record<string, string>>((acc, [key, correctedId]) => {
    const originalNormalizedId = key.slice(selectedLeague.length + 1)

    const officialPilot = officialLeaguePilots.find(
      (pilot) =>
        normalizeDriverLookupName(pilot) === originalNormalizedId
    )

    if (officialPilot) {
      acc[normalizeDriverLookupName(correctedId)] = officialPilot
    }

    return acc
  }, {})
  const unresolvedMap = new Map<string, UnresolvedDriverCandidate>()

  const baseRows = previewRows.map((r) => {
    const originalPilot = String(r.pilota ?? "").trim()
    const manualPilot = manualPilotOverrides[r.sourcePosGara]
    const hasManualPilot = manualPilot !== undefined

    let resolvedPilot = String(manualPilot ?? originalPilot).trim()

    if (!hasManualPilot && resolvedPilot) {
      const normalizedRaw = normalizeDriverLookupName(resolvedPilot)

      const correctedOfficial = correctedDriverIdsForLeague[normalizedRaw]
const aliasResolvedOfficial = aliasMapForLeague[normalizedRaw]

if (correctedOfficial) {
  resolvedPilot = correctedOfficial
} else if (aliasResolvedOfficial) {
  resolvedPilot = aliasResolvedOfficial
} else {
  const exactOfficial = officialLeaguePilots.find(
    (pilot) => normalizeDriverLookupName(pilot) === normalizedRaw
  )

        if (exactOfficial) {
          resolvedPilot = exactOfficial
        } else {
          const bestMatch = findBestOfficialPilotMatch(resolvedPilot, officialLeaguePilots)

          if (bestMatch?.isSafeAutoMatch && bestMatch.score >= 0.96) {
  resolvedPilot = bestMatch.officialName
} else if (normalizedRaw) {
            const unresolvedId = `${selectedLeague}:${normalizedRaw}`

            if (!unresolvedMap.has(unresolvedId)) {
  unresolvedMap.set(unresolvedId, {
    id: unresolvedId,
    rawName: resolvedPilot,
    normalizedRawName: normalizedRaw,
    league: selectedLeague,
    suggestedOfficialName: bestMatch?.officialName || "",
    suggestedScore: bestMatch?.score || 0,
  })
}
          }
        }
      }
    }

    const manualDistaccoValue = (manualDistaccoOverrides[r.sourcePosGara] ?? "").trim()

const manualAutoValue = String(
  manualAutoOverrides[r.sourcePosGara] ?? ""
).trim()

const rawAutoValue = String(r.auto ?? "").trim()
const bestCarMatch = findBestUnionCarMatch(rawAutoValue)

const resolvedAuto =
  manualAutoValue ||
  (bestCarMatch?.isSafeAutoMatch
    ? bestCarMatch.officialName
    : "")

return {
  ...r,
  pilota: resolvedPilot,
  auto: resolvedAuto,

  tempoTotaleGara:
  manualDistaccoValue === "NC"
    ? "NC"
    : r.tempoTotaleGara,

distaccoDalPrimo: (manualDistaccoValue || r.distaccoDalPrimo || "").trim(),

// Eccezione UNION Gara 1 - AMA A11: GV Bolker
migliorGiroGara:
  currentRace === 1 &&
  selectedLeague === "AMA" &&
  selectedLobby === "A11" &&
  normalizeDriverLookupName(resolvedPilot) === "bolker"
    ? "1:20.715"
    : r.migliorGiroGara,

  tempoQualifica: (() => {
  const value = (
    showQualiModal
      ? (manualQualiDraft[r.sourcePosGara] ?? manualQualiOverrides[r.sourcePosGara] ?? r.tempoQualifica ?? "")
      : (manualQualiOverrides[r.sourcePosGara] ?? r.tempoQualifica ?? "")
  ).trim()

  return value === "-" ? "" : value
})(),
    }
  })

    for (const q of qualiRows) {
    const qualiName = String(q.pilota || "").trim()
    if (!qualiName) continue

    const normalizedRaw = normalizeDriverLookupName(qualiName)
    if (!normalizedRaw) continue

    const alreadyOfficial = officialLeaguePilots.some(
      (pilot) => normalizeDriverLookupName(pilot) === normalizedRaw
    )

    const alreadyAlias = !!aliasMapForLeague[normalizedRaw]

    const alreadyInRaceAsOfficialOrAlias = baseRows.some((row) => {
  const rowKey = normalizeDriverLookupName(row.pilota)

  return (
    rowKey === normalizedRaw &&
    (
      officialLeaguePilots.some(
        (pilot) => normalizeDriverLookupName(pilot) === rowKey
      ) ||
      !!aliasMapForLeague[rowKey]
    )
  )
})

    const hasTime = String(q.tempo || "").trim().length > 0

    if (
      hasTime &&
      !alreadyOfficial &&
      !alreadyAlias &&
      !alreadyInRaceAsOfficialOrAlias
    ) {
      const bestMatch = findBestOfficialPilotMatch(qualiName, officialLeaguePilots)
      const unresolvedId = `${selectedLeague}:${normalizedRaw}`

      if (!unresolvedMap.has(unresolvedId)) {
  unresolvedMap.set(unresolvedId, {
    id: unresolvedId,
    rawName: qualiName,
    normalizedRawName: normalizedRaw,
    league: selectedLeague,
    suggestedOfficialName: bestMatch?.officialName || "",
    suggestedScore: bestMatch?.score || 0,
  })
}
    }
  }

  return {
    baseRows,
    unresolvedCandidates: Array.from(unresolvedMap.values()),
  }
}, [
  previewRows,
  qualiRows,
  manualPilotOverrides,
  manualAutoOverrides,
  manualDistaccoOverrides,
  manualQualiOverrides,
  manualQualiDraft,
  showQualiModal,
  workbenchDriverLeagueMap,
  expectedLobbyDrivers,
  driverAliasMap,
  selectedLeague,
  currentRace,
  championshipState,
])

const unresolvedLeagueDrivers = leagueDriverResolution.unresolvedCandidates

const activeUnknownDriver =
  unresolvedLeagueDrivers.find(
    (driver) => !dismissedUnknownDriverIds.includes(driver.id)
  ) || null

const displayRows = useMemo<DisplayRow[]>(() => {
  if (leagueDriverResolution.baseRows.length === 0) return []

  const baseRows = leagueDriverResolution.baseRows

  let bestQualiMs: number | null = null
  let bestSourcePos: number | null = null

  for (const row of baseRows) {
    const ms = parseMmSsMmm((row.tempoQualifica || "").trim())
    if (ms == null) continue

    if (bestQualiMs == null || ms < bestQualiMs) {
      bestQualiMs = ms
      bestSourcePos = row.sourcePosGara
    }
  }

  const rowsWithPole = baseRows.map((row) => ({
    ...row,
    pole: bestSourcePos != null && row.sourcePosGara === bestSourcePos ? "POLE" : "",
  }))

  const expectedLobbyPilots = expectedLobbyDrivers
  .map((name) => String(name || "").trim())
  .filter(Boolean)

const presentPilotKeys = new Set(
  rowsWithPole.map((row) => normalizeDriverNameForChampionship(row.pilota))
)

const maxSourcePos = rowsWithPole.reduce(
    (max, row) => Math.max(max, Number(row.sourcePosGara) || 0),
    0
  )

  const missingDnpRows: DisplayRow[] = expectedLobbyPilots
  .filter((pilot) => {
    const key = normalizeDriverNameForChampionship(pilot)

    return !presentPilotKeys.has(key)
  })
  .map((pilot, index) => ({
    posGara: rowsWithPole.length + index + 1,
    sourcePosGara: maxSourcePos + index + 1,
    pilota: pilot,
    auto:
  manualAutoOverrides[maxSourcePos + index + 1] ||
  Object.entries(championshipState.driverCars).find(
  ([savedPilot]) =>
    normalizeDriverNameForChampionship(savedPilot) ===
    normalizeDriverNameForChampionship(pilot)
)?.[1] ||
  "---",
    tempoTotaleGara: "ASS-I",
    distaccoDalPrimo: "ASS-I",
    migliorGiroGara: "",
    tempoQualifica:
  manualQualiOverrides[maxSourcePos + index + 1] || "",
    pole: "",
  }))

  return [...rowsWithPole, ...missingDnpRows]

}, [
  leagueDriverResolution.baseRows,
  expectedLobbyDrivers,
  selectedLeague,
  manualAutoOverrides,
  manualQualiOverrides,
])
    const hasManualPilotOverrides = useMemo(() => {
    return Object.keys(manualPilotOverrides).length > 0
  }, [manualPilotOverrides])

  const hasManualDistaccoOverrides = useMemo(() => {
    return Object.keys(manualDistaccoOverrides).length > 0
  }, [manualDistaccoOverrides])

  const shouldSyncDgTableWithManualEdits = useMemo(() => {
    return hasManualPilotOverrides || hasManualDistaccoOverrides
  }, [hasManualPilotOverrides, hasManualDistaccoOverrides])

  const bestQuali = useMemo(() => {
    const poleRow = displayRows.find((r) => (r.pole || "").trim().toUpperCase() === "POLE")
    if (poleRow) {
      return `${poleRow.pilota || "?"}  ${poleRow.tempoQualifica || "NO TIME"}`
    }

    let bestMs: number | null = null
    let bestTime = ""
    let bestPilot = ""

    for (const r of displayRows) {
      const t = (r.tempoQualifica || "").trim()
      const ms = parseMmSsMmm(t)
      if (ms == null) continue
      if (bestMs == null || ms < bestMs) {
        bestMs = ms
        bestTime = t
        bestPilot = r.pilota || ""
      }
    }

    return bestTime ? `${bestPilot || "?"}  ${bestTime}` : ""
  }, [displayRows])

  const bestRaceLap = useMemo(() => {
    let bestMs: number | null = null
    let bestTime = ""
    let bestPilot = ""

    for (const r of displayRows) {
      const t = (r.migliorGiroGara || "").trim()
      const ms = parseMmSsMmm(t)
      if (ms == null) continue
      if (bestMs == null || ms < bestMs) {
        bestMs = ms
        bestTime = t
        bestPilot = r.pilota || ""
      }
    }

    return bestTime ? `${bestPilot || "?"}  ${bestTime}` : ""
  }, [displayRows])

    

    const finalRows = useMemo<DisplayRow[]>(() => {
    if (displayRows.length === 0) return []

    const useEditedOrderingForDg = shouldSyncDgTableWithManualEdits

    const detectedLeaderRow =
      displayRows.find((r) => parseAbsoluteRaceTimeMs(r.tempoTotaleGara) != null) ||
      displayRows.find((r) => r.posGara === 1) ||
      displayRows[0]

    const detectedLeaderMs = detectedLeaderRow
      ? parseAbsoluteRaceTimeMs(detectedLeaderRow.tempoTotaleGara)
      : null

    const orderedRows = useEditedOrderingForDg
      ? [...displayRows].sort((a, b) => {
          const aTempo = tempoLikeGt7(a)
          const bTempo = tempoLikeGt7(b)

          const aIsNonComparable = isNonComparableRaceValue(aTempo)
          const bIsNonComparable = isNonComparableRaceValue(bTempo)

          let aMs: number | null = null
          let bMs: number | null = null

          if (!aIsNonComparable && detectedLeaderMs != null) {
            aMs =
              parseAbsoluteRaceTimeMs(a.tempoTotaleGara) ??
              (a.posGara === 1
                ? parseAbsoluteRaceTimeMs(a.tempoTotaleGara)
                : (() => {
                    const gap = parseGapToMs(a.distaccoDalPrimo)
                    return gap != null ? detectedLeaderMs + gap : null
                  })())
          }

          if (!bIsNonComparable && detectedLeaderMs != null) {
            bMs =
              parseAbsoluteRaceTimeMs(b.tempoTotaleGara) ??
              (b.posGara === 1
                ? parseAbsoluteRaceTimeMs(b.tempoTotaleGara)
                : (() => {
                    const gap = parseGapToMs(b.distaccoDalPrimo)
                    return gap != null ? detectedLeaderMs + gap : null
                  })())
          }

          if (aMs != null && bMs != null) {
            if (aMs !== bMs) return aMs - bMs
            return a.posGara - b.posGara
          }

          if (aMs != null && bMs == null) return -1
          if (aMs == null && bMs != null) return 1

          return a.posGara - b.posGara
        })
      : [...displayRows].sort((a, b) => a.posGara - b.posGara)

    const leaderRow = orderedRows.find((r) => r.posGara === 1) || orderedRows[0]
    const leaderMs = leaderRow ? parseAbsoluteRaceTimeMs(leaderRow.tempoTotaleGara) : null

    if (leaderMs == null) {
  return orderedRows.map((r, i) => {
    const key = getPrtRowStableKey(r.sourcePosGara)
    const rawTempo = tempoLikeGt7(r)
    const upperTempo = rawTempo.trim().toUpperCase()
    const manualStatus = String(
  manualDistaccoOverrides[r.sourcePosGara] ?? ""
).trim().toUpperCase()

if (manualStatus === "NC") {
  return {
    ...r,
    posGara: i + 1,
    tempoTotaleGara: "NC",
    distaccoDalPrimo: "NC",
  }
}
    const absenceValue =
  upperTempo === "ASS-I" || upperTempo === "ASS-G"
    ? absenceOverrides[key] || upperTempo
    : null
    const isManualDsq = !!manualDsqOverrides[key]
    if (isManualDsq) {
  return {
    ...r,
    posGara: i + 1,
    tempoTotaleGara: "DSQ",
    distaccoDalPrimo: "DSQ",
  }
}
    if (absenceValue && !manualDistaccoOverrides[r.sourcePosGara]) {
  return {
    ...r,
    posGara: i + 1,
    tempoTotaleGara: absenceValue,
    distaccoDalPrimo: absenceValue,
  }
}
    const isBaseDnf =
  upperTempo === "DNF" ||
  upperTempo === "DNF-I" ||
  upperTempo === "DNFV"
    const dnfValue = isBaseDnf ? dnfOverrides[key] || "NC" : null
        

        if (dnfValue) {
          return {
            ...r,
            posGara: i + 1,
            tempoTotaleGara: dnfValue,
            distaccoDalPrimo: dnfValue,
          }
        }

        return { ...r, posGara: i + 1 }
      })
    }

    const comparable: Array<{
      orderedIndex: number
      row: DisplayRow
      penalizedMs: number
    }> = []

    const nonComparable: Array<{
      orderedIndex: number
      row: DisplayRow
    }> = []

    const dsqRows: Array<{
      orderedIndex: number
      row: DisplayRow
    }> = []

    const resolvedBaseMsByOrderedIndex = new Map<number, number>()

    for (let i = 0; i < orderedRows.length; i++) {
  const row = orderedRows[i]
  const key = getPrtRowStableKey(row.sourcePosGara)
  const rawTempo = tempoLikeGt7(row)
  const isDoppiato = isDoppiatoValue(rawTempo)

  if (manualDsqOverrides[key]) {
  continue
}
      const manualGap = (lapOverrides[key] || "").trim()

      let baseMs: number | null = null

      if (isDoppiato && manualGap) {
        const manualGapMs = parseManualLeaderGapInputMs(manualGap)
        const prevIndex = i - 1

        if (
          manualGapMs != null &&
          prevIndex >= 0 &&
          resolvedBaseMsByOrderedIndex.has(prevIndex)
        ) {
          const prevMs = resolvedBaseMsByOrderedIndex.get(prevIndex)!
          baseMs = prevMs + manualGapMs
        }
      } else {
        baseMs = resolveComparableRaceMs(row, leaderMs)
      }

      if (baseMs != null) {
        resolvedBaseMsByOrderedIndex.set(i, baseMs)
      }
    }

    for (let i = 0; i < orderedRows.length; i++) {
      const row = orderedRows[i]
      const key = getPrtRowStableKey(row.sourcePosGara)
      const isDsq =
  (row.tempoTotaleGara || "").trim().toUpperCase() === "DSQ" ||
  !!manualDsqOverrides[key]

      if (isDsq) {
        dsqRows.push({ orderedIndex: i, row })
        continue
      }

      const baseMs = resolvedBaseMsByOrderedIndex.get(i)
      if (baseMs == null) {
        nonComparable.push({ orderedIndex: i, row })
        continue
      }

      const penaltySec = penalties[key] || 0

      comparable.push({
        orderedIndex: i,
        row,
        penalizedMs: baseMs + penaltySec * 1000,
      })
    }

    comparable.sort((a, b) => {
      if (a.penalizedMs !== b.penalizedMs) return a.penalizedMs - b.penalizedMs
      return a.orderedIndex - b.orderedIndex
    })

    const newLeader = comparable[0]?.penalizedMs ?? leaderMs

    const updatedComparable = comparable.map((item, idx) => {
      const isLeader = idx === 0
      return {
        ...item.row,
        posGara: idx + 1,
        tempoTotaleGara: formatAbsoluteRaceTime(item.penalizedMs),
        distaccoDalPrimo: isLeader ? "-" : formatGapFromLeader(item.penalizedMs - newLeader),
      }
    })

    const updatedNonComparable = nonComparable
  .sort((a, b) => a.orderedIndex - b.orderedIndex)
  .map((item, idx) => {
    const key = getPrtRowStableKey(item.row.sourcePosGara)
    const rawTempo = tempoLikeGt7(item.row)
    const upperTempo = rawTempo.trim().toUpperCase()
    const manualStatus = String(
  manualDistaccoOverrides[item.row.sourcePosGara] ?? ""
).trim().toUpperCase()

if (manualStatus === "NC") {
  return {
    ...item.row,
    posGara: updatedComparable.length + idx + 1,
    tempoTotaleGara: "NC",
    distaccoDalPrimo: "NC",
  }
}
    const absenceValue =
  upperTempo === "ASS-I" || upperTempo === "ASS-G"
    ? absenceOverrides[key] || upperTempo
    : null
    const isManualDsq = !!manualDsqOverrides[key]
    if (isManualDsq) {
  return {
    ...item.row,
    posGara: updatedComparable.length + idx + 1,
    tempoTotaleGara: "DSQ",
    distaccoDalPrimo: "DSQ",
  }
}
    if (absenceValue && !manualDistaccoOverrides[item.row.sourcePosGara]) {
  return {
    ...item.row,
    posGara: updatedComparable.length + idx + 1,
    tempoTotaleGara: absenceValue,
    distaccoDalPrimo: absenceValue,
  }
}
    const isBaseDnf =
  upperTempo === "DNF" ||
  upperTempo === "DNF-I" ||
  upperTempo === "DNFV"
    const dnfValue = isBaseDnf ? dnfOverrides[key] || "NC" : null

        if (dnfValue) {
          return {
            ...item.row,
            posGara: updatedComparable.length + idx + 1,
            tempoTotaleGara: dnfValue,
            distaccoDalPrimo: dnfValue,
          }
        }

        return {
          ...item.row,
          posGara: updatedComparable.length + idx + 1,
        }
      })

    const updatedDsq = dsqRows
      .sort((a, b) => a.orderedIndex - b.orderedIndex)
      .map((item, idx) => ({
        ...item.row,
        posGara: updatedComparable.length + updatedNonComparable.length + idx + 1,
        tempoTotaleGara: "DSQ",
        distaccoDalPrimo: "DSQ",
      }))

    return [...updatedComparable, ...updatedNonComparable, ...updatedDsq]
  }, [
  displayRows,
  penalties,
  lapOverrides,
  dnfOverrides,
  absenceOverrides,
  manualDsqOverrides,
  shouldSyncDgTableWithManualEdits,
])

  // AREA 9.6D — controllo vettura vincolata per pilota
const driverCarMismatches = useMemo(() => {
  return finalRows.flatMap((row) => {
    const pilot = String(row.pilota || "").trim()
    const currentCar = String(row.auto || "").trim()
    const lockedCar = String(
  championshipState.driverCars[normalizeDriverLookupName(pilot)] ||
  championshipState.driverCars[pilot] ||
  ""
).trim()

    if (!pilot || !currentCar || !lockedCar) {
      return []
    }

    if (currentCar === lockedCar) {
      return []
    }

    return [
      {
        pilot,
        lockedCar,
        currentCar,
      },
    ]
  })
}, [finalRows, championshipState.driverCars])
  
  const matchSummary = useMemo<PrtMatchSummary>(() => {
  if (finalRows.length === 0) {
    return {
      overallStatus: "warn",
      percentage: 0,
      fields: {
        posizione: "warn",
        pilota: "warn",
        auto: "warn",
        distacchi: "warn",
        pp: "warn",
        gv: "warn",
        gara: "warn",
        lobby: "warn",
        lega: "warn",
      },
      notes: ["Nessun dato da verificare."],
    }
  }

  const notes: string[] = []

  let posizione: MatchFieldStatus = "ok"
  let pilota: MatchFieldStatus = "ok"
  let auto: MatchFieldStatus = "ok"
  let distacchi: MatchFieldStatus = "ok"
  let pp: MatchFieldStatus = "ok"
  let gv: MatchFieldStatus = "ok"
  let gara: MatchFieldStatus = "ok"
  let lobby: MatchFieldStatus = "ok"
  let lega: MatchFieldStatus = "ok"

  // ---------------- POSIZIONI ----------------
  const positions = finalRows.map((r) => r.posGara)
  const isSequential = positions.every((p, i) => p === i + 1)

  if (!isSequential) {
    posizione = "error"
    notes.push("Ordine posizioni non consecutivo.")
  }

  // ---------------- PILOTI ----------------
  const names = finalRows.map((r) => (r.pilota || "").trim().toLowerCase())
  const hasEmptyName = names.some((n) => !n)
  const hasDuplicates = new Set(names).size !== names.length

  if (hasEmptyName) {
    pilota = "error"
    notes.push("Presente almeno un pilota vuoto.")
  } else if (hasDuplicates) {
    pilota = "warn"
    notes.push("Possibili piloti duplicati.")
  }

  // ---------------- AUTO ----------------

const hasUnresolvedAuto = finalRows.some((r) => {
  const raceValue = tempoLikeGt7(r).trim().toUpperCase()

  const isAbsence =
    raceValue === "ASS-I" ||
    raceValue === "ASS-G"

  if (isAbsence) return false

  const value = (r.auto || "").trim()

  return (
    !value ||
    !UNION_GR2_CARS.some((car) => car === value)
  )
})

if (hasUnresolvedAuto) {
  auto = "error"
  notes.push(
    "Una o più auto non sono state associate a una Gr.2 UNION."
  )
}

  // ---------------- DISTACCHI ----------------
  const validDistacco = finalRows.every((r, i) => {
    if (i === 0) return true
    const d = (r.distaccoDalPrimo || "").trim()

        return (
      /^\+\d{1,2}:\d{2}\.\d{3}$/.test(d) ||
      /^\+\d{1,2}\.\d{3}$/.test(d) ||
      /^DNF$/i.test(d) ||
      /^DNFV$/i.test(d) ||
      /^DNP$/i.test(d) ||
      /^ASS-I$/i.test(d) ||
/^ASS-G$/i.test(d) ||
      /^DSQ$/i.test(d) ||
      /^DOPPIATO$/i.test(d) ||
      /^\d+giro$/i.test(d)
    )
  })

  if (!validDistacco) {
    distacchi = "warn"
    notes.push("Almeno un distacco non standard.")
  }

  // ---------------- PP / GV ----------------
  const poleRows = finalRows.filter((r) => (r.pole || "").trim().toUpperCase() === "POLE")

  if (poleRows.length > 1) {
    pp = "error"
    notes.push("Più di una PP rilevata.")
  } else if (poleRows.length === 0) {
    pp = "warn"
    notes.push("PP non rilevata.")
  }

  let bestLapRowsCount = 0
  let bestLapMs: number | null = null

  for (const r of finalRows) {
    const ms = parseMmSsMmm((r.migliorGiroGara || "").trim())
    if (ms == null) continue

    if (bestLapMs == null || ms < bestLapMs) {
      bestLapMs = ms
      bestLapRowsCount = 1
    } else if (ms === bestLapMs) {
      bestLapRowsCount += 1
    }
  }

  if (bestLapMs == null) {
    gv = "warn"
    notes.push("GV non rilevata.")
  } else if (bestLapRowsCount > 1) {
    gv = "warn"
    notes.push("Possibile pari miglior giro.")
  }

  // ---------------- META ----------------
  const garaValue = String(effectiveGara || "").trim()
  const lobbyValue = String(unionMeta.lobby || "").trim()
  const legaValue = String(effectiveLega || "").trim()

  if (!garaValue || garaValue === "-") {
  gara = "warn"
  notes.push("Numero gara non rilevato.")
} else {
  const numericGara = Number(garaValue)

  if (!Number.isNaN(numericGara) && numericGara === 18) {
    gara = "warn"
    notes.push("Numero gara sospetto rilevato automaticamente. Inserisci manualmente.")
  }
}

  if (!lobbyValue && unionMode) {
    lobby = "warn"
    notes.push("Lobby non rilevata.")
  }

  if (!legaValue) {
    lega = "warn"
    notes.push("Lega non rilevata.")
  }

  const fields = {
    posizione,
    pilota,
    auto,
    distacchi,
    pp,
    gv,
    gara,
    lobby,
    lega,
  }

  const values = Object.values(fields)
  const okCount = values.filter((v) => v === "ok").length
  const warnCount = values.filter((v) => v === "warn").length
  const errorCount = values.filter((v) => v === "error").length

  let percentage = 100
  let overallStatus: "ok" | "warn" | "error" = "ok"

  if (errorCount > 0) {
    overallStatus = "error"
    percentage = Math.round(((okCount + warnCount * 0.5) / values.length) * 100)
  } else if (warnCount > 0) {
    overallStatus = "warn"
    percentage = Math.round(((okCount + warnCount * 0.8) / values.length) * 100)
  }

  if (percentage < 0) percentage = 0
  if (percentage > 100) percentage = 100

  return {
    overallStatus,
    percentage,
    fields,
    notes,
  }
}, [finalRows, unionMeta, unionMode, effectiveGara, effectiveLega])

  const dgTableRows = useMemo<DisplayRow[]>(() => {
    if (!shouldSyncDgTableWithManualEdits) {
      return [...displayRows].sort((a, b) => a.posGara - b.posGara)
    }

    return [...finalRows].sort((a, b) => a.posGara - b.posGara)
  }, [shouldSyncDgTableWithManualEdits, displayRows, finalRows])

  const dgInfo = useMemo(() => {
    const leaderRow = dgTableRows.find((r) => r.posGara === 1) || dgTableRows[0]
    const leaderMs = leaderRow ? parseAbsoluteRaceTimeMs(leaderRow.tempoTotaleGara) : null

    return dgTableRows.map((row, index) => {
      const key = getPrtRowStableKey(row.sourcePosGara)
      const rawTempo = tempoLikeGt7(row)
      const isDoppiato = isDoppiatoValue(rawTempo)
      const doppiaggioLabel =
  /^\d+GIRO$/i.test(rawTempo.trim())
    ? rawTempo.trim().toUpperCase()
    : ""
const isDnf = /^(DNF|DNF-I|DNFV)$/i.test(rawTempo.trim())
const isAbsence = /^(ASS-I|ASS-G)$/i.test(rawTempo.trim())
const absenceValue: AbsenceOverrideValue =
  absenceOverrides[key] || (rawTempo.trim().toUpperCase() === "ASS-G" ? "ASS-G" : "ASS-I")
      const manualGap = (lapOverrides[key] || "").trim()
      const manualGapMs = isDoppiato ? parseManualLeaderGapInputMs(manualGap) : null
      const comparable = manualGapMs != null || isRowComparable(row, leaderMs)

      return {
  index,
  row,
  key,
  isDoppiato,
  doppiaggioLabel,
  isDnf,
  isAbsence,
  absenceValue,
  comparable,
        canEditPenalty: true,
        manualGap,
        manualGapValid: manualGap.length === 0 ? true : manualGapMs != null,
        manualGapMs,
      }
    })
  }, [dgTableRows, lapOverrides, absenceOverrides])

  const finalCsv = useMemo(
  () => buildCsvFromRows(finalRows, { ...unionMeta, gara: normalizedGaraForOutput, lega: effectiveLega }),
  [finalRows, unionMeta, normalizedGaraForOutput, effectiveLega]
)

  const hasAnyPenalty = useMemo(
  () => Object.values(penalties).some((seconds) => seconds > 0),
  [penalties]
)

  const winner = useMemo(() => finalRows[0]?.pilota || "-", [finalRows])
  

  const currentRaceSnapshot = useMemo<SavedRaceState>(() => {
  return championshipState.races[currentRace] || {}
}, [championshipState, currentRace])

function getDefinitiveAbsenceCounts(
  raceNumber: number
): Record<string, number> {
  const counts: Record<string, number> = {}

  for (let race = 1; race <= raceNumber; race++) {
    const raceState = championshipState.races[race]
    if (!raceState) continue

    for (const league of UNION_RANKS) {
      const lobbyState = raceState[league]
      if (!lobbyState) continue

      for (const snapshot of Object.values(lobbyState)) {
        if (!snapshot) continue

        for (const row of snapshot.finalRows || []) {
          if (
            tempoLikeGt7(row).trim().toUpperCase() !== "ASS-I"
          ) {
            continue
          }

          const key = normalizeDriverNameForChampionship(
            row.pilota
          )

          if (!key) continue

          counts[key] = (counts[key] || 0) + 1
        }
      }
    }
  }

  return counts
}

const unjustifiedAbsenceCounts = useMemo(() => {
  const counts: Record<string, number> = {}

  for (let raceNumber = 1; raceNumber <= currentRace; raceNumber++) {
    const raceState = championshipState.races[raceNumber]
    if (!raceState) continue

    for (const league of CHAMPIONSHIP_LEAGUES) {
      const lobbyState = raceState[league]
      if (!lobbyState) continue

      for (const [lobby, snapshot] of Object.entries(lobbyState)) {
        if (!snapshot) continue

        // La lobby attualmente aperta viene conteggiata dai finalRows,
        // così evitiamo un doppio conteggio se era già stata salvata.
        if (
          raceNumber === currentRace &&
          league === selectedLeague &&
          lobby === selectedLobby
        ) {
          continue
        }

        for (const row of snapshot.finalRows || []) {
          if (tempoLikeGt7(row).trim().toUpperCase() !== "ASS-I") continue

          const key = normalizeDriverNameForChampionship(row.pilota)
          if (!key) continue

          counts[key] = (counts[key] || 0) + 1
        }
      }
    }
  }

  for (const row of finalRows) {
    if (tempoLikeGt7(row).trim().toUpperCase() !== "ASS-I") continue

    const key = normalizeDriverNameForChampionship(row.pilota)
    if (!key) continue

    counts[key] = (counts[key] || 0) + 1
  }

  return counts
}, [
  championshipState,
  currentRace,
  selectedLeague,
  selectedLobby,
  finalRows,
])

const currentRoundMovements = useMemo<RoundMovementState>(() => {
  return championshipState.roundMovements?.[currentRace] || {}
}, [championshipState, currentRace])

function getRoundMovementsForLeague(league: ChampionshipLeagueKey): LeagueMovementEntry[] {
  return currentRoundMovements[league] || []
}

function saveRoundMovementsForLeague(
  league: ChampionshipLeagueKey,
  entries: LeagueMovementEntry[]
) {
  setChampionshipState((prev) => ({
    ...prev,
    roundMovements: {
      ...prev.roundMovements,
      [currentRace]: {
        ...(prev.roundMovements?.[currentRace] || {}),
        [league]: entries,
      },
    },
  }))
}

function addRoundMovementEntry(
  league: ChampionshipLeagueKey,
  entry: LeagueMovementEntry
) {
  const currentEntries = getRoundMovementsForLeague(league)

  saveRoundMovementsForLeague(league, [...currentEntries, entry])
}

function removeRoundMovementEntry(
  league: ChampionshipLeagueKey,
  indexToRemove: number
) {
  const currentEntries = getRoundMovementsForLeague(league)

  saveRoundMovementsForLeague(
    league,
    currentEntries.filter((_, index) => index !== indexToRemove)
  )
}

function getAutoTargetLeague(
  fromLeague: ChampionshipLeagueKey,
  type: MovementType
): ChampionshipLeagueKey {
  const index = CHAMPIONSHIP_LEAGUES.indexOf(fromLeague)

  if (type === "promote") {
    return CHAMPIONSHIP_LEAGUES[index - 1] || fromLeague
  }

  if (type === "relegate") {
    return CHAMPIONSHIP_LEAGUES[index + 1] || fromLeague
  }

  return fromLeague
}

function resetMovementDraft(baseLeague?: ChampionshipLeagueKey) {
  const nextLeague = baseLeague || selectedLeague
  const autoTarget = getAutoTargetLeague(nextLeague, "promote")

  setMovementDraftLeague(nextLeague)
  setMovementDraftDriverName("")
  setMovementDraftType("promote")
  setMovementDraftTargetLeague(autoTarget)
  setMovementDrawerAction("move")
  setMovementDraftTargetDriver("")
}

useEffect(() => {
  const autoTarget = getAutoTargetLeague(
    movementDraftLeague,
    movementDraftType
  )

  setMovementDraftTargetLeague(autoTarget)
}, [movementDraftLeague, movementDraftType])

useEffect(() => {
  const availablePilots = workbenchDriverLeagueMap[movementDraftLeague] || []

  if (!availablePilots.includes(movementDraftDriverName)) {
    setMovementDraftDriverName("")
  }
}, [movementDraftLeague, movementDraftDriverName, workbenchDriverLeagueMap])

function submitMovementDraft() {
  const cleanDriverName = String(movementDraftDriverName || "").trim()
  if (!cleanDriverName) return

  const createdEntry: LeagueMovementEntry = {
    driverName: cleanDriverName,
    fromLeague: movementDraftLeague,
    toLeague: movementDraftTargetLeague,
    type: movementDraftType,
    drawerAction: movementDrawerAction,
    targetDriverName: movementDraftTargetDriver || null,
  }

  addRoundMovementEntry(movementDraftLeague, createdEntry)
setLastCreatedMovement(createdEntry)

resetMovementDraft(movementDraftLeague)
setShowMovementCreatedModal(true)
}

function applySingleMovementToDrawer(entry: LeagueMovementEntry) {
  setWorkbenchDriverLeagueMap((prev) => {
    const next: DriverLeagueMap = {
  STAR: [...prev.STAR],
  ELITE: [...prev.ELITE],
  "PRO GOLD": [...prev["PRO GOLD"]],
  "PRO SILVER": [...prev["PRO SILVER"]],
  "PRO AMA": [...prev["PRO AMA"]],
  AMA: [...prev.AMA],
}

    const normalizedDriver = normalizeDriverNameForChampionship(entry.driverName)
    const normalizedTarget = normalizeDriverNameForChampionship(entry.targetDriverName || "")

    const movingDriverName =
      next[entry.fromLeague].find(
        (pilot) => normalizeDriverNameForChampionship(pilot) === normalizedDriver
      ) || entry.driverName

    if (!movingDriverName) {
      return prev
    }

    if (entry.drawerAction === "move") {
      next[entry.fromLeague] = next[entry.fromLeague].filter(
        (pilot) => normalizeDriverNameForChampionship(pilot) !== normalizedDriver
      )

      const alreadyExistsInTarget = next[entry.toLeague].some(
        (pilot) => normalizeDriverNameForChampionship(pilot) === normalizedDriver
      )

      if (!alreadyExistsInTarget) {
        next[entry.toLeague].push(movingDriverName)
      }
    }

    if (entry.drawerAction === "swap") {
      if (!normalizedTarget) return prev

      const targetDriverName =
        next[entry.toLeague].find(
          (pilot) => normalizeDriverNameForChampionship(pilot) === normalizedTarget
        ) || entry.targetDriverName

      if (!targetDriverName) return prev

      next[entry.fromLeague] = next[entry.fromLeague].filter(
        (pilot) => normalizeDriverNameForChampionship(pilot) !== normalizedDriver
      )

      next[entry.toLeague] = next[entry.toLeague].filter(
        (pilot) => normalizeDriverNameForChampionship(pilot) !== normalizedTarget
      )

      const movingAlreadyInTarget = next[entry.toLeague].some(
        (pilot) => normalizeDriverNameForChampionship(pilot) === normalizedDriver
      )

      if (!movingAlreadyInTarget) {
        next[entry.toLeague].push(movingDriverName)
      }

      const targetAlreadyInSource = next[entry.fromLeague].some(
        (pilot) => normalizeDriverNameForChampionship(pilot) === normalizedTarget
      )

      if (!targetAlreadyInSource) {
        next[entry.fromLeague].push(targetDriverName)
      }
    }

    if (entry.drawerAction === "replace_remove") {
      if (!normalizedTarget) return prev

      const targetExists = next[entry.toLeague].some(
        (pilot) => normalizeDriverNameForChampionship(pilot) === normalizedTarget
      )

      if (!targetExists) return prev

      next[entry.fromLeague] = next[entry.fromLeague].filter(
        (pilot) => normalizeDriverNameForChampionship(pilot) !== normalizedDriver
      )

      next[entry.toLeague] = next[entry.toLeague].filter(
        (pilot) => normalizeDriverNameForChampionship(pilot) !== normalizedTarget
      )

      const alreadyExistsInTarget = next[entry.toLeague].some(
        (pilot) => normalizeDriverNameForChampionship(pilot) === normalizedDriver
      )

      if (!alreadyExistsInTarget) {
        next[entry.toLeague].push(movingDriverName)
      }
    }

    for (const league of CHAMPIONSHIP_LEAGUES) {
      next[league] = next[league]
        .filter(Boolean)
        .filter((pilot, index, arr) => {
          const norm = normalizeDriverNameForChampionship(pilot)
          return arr.findIndex((p) => normalizeDriverNameForChampionship(p) === norm) === index
        })
        .sort((a, b) => a.localeCompare(b, "it", { sensitivity: "base" }))
    }

    return next
  })
}

function applyCurrentRoundMovementsToDrawer() {
  if (!hasCurrentRoundMovements) return

  setWorkbenchDriverLeagueMap((prev) => {
    const next: DriverLeagueMap = {
  STAR: [...prev.STAR],
  ELITE: [...prev.ELITE],
  "PRO GOLD": [...prev["PRO GOLD"]],
  "PRO SILVER": [...prev["PRO SILVER"]],
  "PRO AMA": [...prev["PRO AMA"]],
  AMA: [...prev.AMA],
}

    for (const league of CHAMPIONSHIP_LEAGUES) {
  const entries = getRoundMovementsForLeague(league)

  for (const entry of entries) {
    const normalizedDriver = normalizeDriverNameForChampionship(entry.driverName)
    const normalizedTarget = normalizeDriverNameForChampionship(entry.targetDriverName || "")

    const movingDriverName =
      next[entry.fromLeague].find(
        (pilot) => normalizeDriverNameForChampionship(pilot) === normalizedDriver
      ) || entry.driverName

    if (!movingDriverName) continue

    // MOVE = sposta il pilota dalla lega origine alla lega destinazione
    if (entry.drawerAction === "move") {
      next[entry.fromLeague] = next[entry.fromLeague].filter(
        (pilot) => normalizeDriverNameForChampionship(pilot) !== normalizedDriver
      )

      const alreadyExistsInTarget = next[entry.toLeague].some(
        (pilot) => normalizeDriverNameForChampionship(pilot) === normalizedDriver
      )

      if (!alreadyExistsInTarget) {
        next[entry.toLeague].push(movingDriverName)
      }

      continue
    }

    // SWAP = scambia pilota origine con pilota target
    if (entry.drawerAction === "swap") {
      if (!normalizedTarget) continue

      const targetDriverName =
        next[entry.toLeague].find(
          (pilot) => normalizeDriverNameForChampionship(pilot) === normalizedTarget
        ) || entry.targetDriverName

      if (!targetDriverName) continue

      next[entry.fromLeague] = next[entry.fromLeague].filter(
        (pilot) => normalizeDriverNameForChampionship(pilot) !== normalizedDriver
      )

      next[entry.toLeague] = next[entry.toLeague].filter(
        (pilot) => normalizeDriverNameForChampionship(pilot) !== normalizedTarget
      )

      const movingAlreadyInTarget = next[entry.toLeague].some(
        (pilot) => normalizeDriverNameForChampionship(pilot) === normalizedDriver
      )

      if (!movingAlreadyInTarget) {
        next[entry.toLeague].push(movingDriverName)
      }

      const targetAlreadyInSource = next[entry.fromLeague].some(
        (pilot) => normalizeDriverNameForChampionship(pilot) === normalizedTarget
      )

      if (!targetAlreadyInSource) {
        next[entry.fromLeague].push(targetDriverName)
      }

      continue
    }

    // REPLACE_REMOVE = sposta il pilota origine nella lega target
    // ed elimina il pilota target dalla lega destinazione
    if (entry.drawerAction === "replace_remove") {
      if (!normalizedTarget) continue

      const targetExists = next[entry.toLeague].some(
        (pilot) => normalizeDriverNameForChampionship(pilot) === normalizedTarget
      )

      if (!targetExists) continue

      next[entry.fromLeague] = next[entry.fromLeague].filter(
        (pilot) => normalizeDriverNameForChampionship(pilot) !== normalizedDriver
      )

      next[entry.toLeague] = next[entry.toLeague].filter(
        (pilot) => normalizeDriverNameForChampionship(pilot) !== normalizedTarget
      )

      const alreadyExistsInTarget = next[entry.toLeague].some(
        (pilot) => normalizeDriverNameForChampionship(pilot) === normalizedDriver
      )

      if (!alreadyExistsInTarget) {
        next[entry.toLeague].push(movingDriverName)
      }

      continue
    }
  }
}

    for (const league of CHAMPIONSHIP_LEAGUES) {
      next[league] = next[league]
        .filter(Boolean)
        .filter((pilot, index, arr) => {
          const norm = normalizeDriverNameForChampionship(pilot)
          return arr.findIndex((p) => normalizeDriverNameForChampionship(p) === norm) === index
        })
        .sort((a, b) => a.localeCompare(b, "it", { sensitivity: "base" }))
    }

    return next
  })
}

const hasCurrentRoundMovements = useMemo(() => {
  return CHAMPIONSHIP_LEAGUES.some((league) => {
    const entries = currentRoundMovements[league] || []
    return entries.length > 0
  })
}, [currentRoundMovements])

function isLobbyClosedForRace(
  lobby: string,
  raceNumber: number
): boolean {
  const closedFromRace = championshipState.closedLobbies?.[lobby]

  return (
    typeof closedFromRace === "number" &&
    raceNumber >= closedFromRace
  )
}

function isLobbyVisibleInProvisional(
  lobby: string,
  raceNumber: number
): boolean {
  const closedFromRace = championshipState.closedLobbies?.[lobby]

  return (
    typeof closedFromRace !== "number" ||
    raceNumber < closedFromRace
  )
}

function isLobbyIncomplete(lobby: string, raceNumber: number): boolean {
  return championshipState.incompleteLobbies?.[`${raceNumber}:${lobby}`] === 1
}

function toggleIncompleteLobby() {
  const key = `${currentRace}:${selectedLobby}`

  setChampionshipState((prev) => {
    const incompleteLobbies = { ...(prev.incompleteLobbies || {}) }

    if (incompleteLobbies[key] === 1) {
      delete incompleteLobbies[key]
    } else {
      incompleteLobbies[key] = 1
    }

    return {
      ...prev,
      incompleteLobbies,
    }
  })
}

function closeSelectedLobby() {
  const existingClosure = championshipState.closedLobbies?.[selectedLobby]

  if (typeof existingClosure === "number") {
    window.alert(
      `La lobby ${selectedLobby} è già chiusa dalla Gara ${existingClosure}.`
    )
    return
  }

  const confirmed = window.confirm(
    `CHIUSURA LOBBY\n\n` +
    `Lobby: ${selectedLobby}\n` +
    `Lega: ${selectedLeague}\n` +
    `Decorrenza: Gara ${currentRace}\n\n` +
    `La lobby non sarà più operativa da questa gara fino alla fine del round.\n` +
    `I risultati delle gare precedenti resteranno invariati.\n\n` +
    `Confermi la chiusura?`
  )

  if (!confirmed) return

  setChampionshipState((prev) => ({
    ...prev,
    closedLobbies: {
      ...(prev.closedLobbies || {}),
      [selectedLobby]: currentRace,
    },
  }))
}

function reopenSelectedLobby() {
  const existingClosure = championshipState.closedLobbies?.[selectedLobby]

  if (typeof existingClosure !== "number") return

  const confirmed = window.confirm(
    `Vuoi riaprire la lobby ${selectedLobby}?\n\n` +
    `La chiusura dalla Gara ${existingClosure} sarà annullata.\n` +
    `Nessun risultato storico verrà cancellato.`
  )

  if (!confirmed) return

  setChampionshipState((prev) => {
    const closedLobbies = { ...(prev.closedLobbies || {}) }
    delete closedLobbies[selectedLobby]

    return {
      ...prev,
      closedLobbies,
    }
  })
}

function getProvisionalSavedLobbies(
  raceNumber: number,
  day: keyof typeof UNION_PROVISIONAL_DAYS
) {
  const dayLobbies = UNION_PROVISIONAL_DAYS[day].filter(
  (lobby) => !isLobbyClosedForRace(lobby, raceNumber)
)
  const raceSnapshots = championshipState.races[raceNumber]

  return dayLobbies.flatMap((lobby) => {
    const league = UNION_RANKS.find((rank) =>
      (UNION_LOBBIES_BY_RANK[rank] as readonly string[]).includes(lobby)
    )

    if (!league) return []

    const snapshot = raceSnapshots?.[league]?.[lobby]

    if (!snapshot?.finalRows?.length) return []

    return [{ lobby, league, snapshot }]
  })
}

function getDefinitiveSavedLobbies(
  raceNumber: number,
  league: ChampionshipLeagueKey
) {
  const raceSnapshots = championshipState.races[raceNumber]
  const leagueLobbies = UNION_LOBBIES_BY_RANK[league].filter(
  (lobby) => !isLobbyClosedForRace(lobby, raceNumber)
)

  return leagueLobbies.flatMap((lobby) => {
    const snapshot = raceSnapshots?.[league]?.[lobby]

    if (!snapshot?.finalRows?.length) return []

    return [{ lobby, league, snapshot }]
  })
}

const savedLeagueInCurrentRace = useMemo(() => {
  if (unionFinalsMode) {
    return !!championshipState.finals?.[selectedLeague]
  }

  return !!currentRaceSnapshot[selectedLeague]?.[selectedLobby]
}, [
  unionFinalsMode,
  championshipState.finals,
  currentRaceSnapshot,
  selectedLeague,
  selectedLobby,
])

const savedLeagueStatus = useMemo(() => {
  return Object.fromEntries(
    CHAMPIONSHIP_LEAGUES.map((league) => {
      const activeLobbies = UNION_LOBBIES_BY_RANK[league].filter(
  (lobby) => !isLobbyClosedForRace(lobby, currentRace)
)

      const isComplete =
        activeLobbies.length > 0 &&
        activeLobbies.every(
          (lobby) => !!currentRaceSnapshot[league]?.[lobby]
        )

      return [league, isComplete]
    })
  ) as Record<ChampionshipLeagueKey, boolean>
}, [championshipState.expectedDrivers, championshipState.closedLobbies, currentRace, currentRaceSnapshot])

const availableImportLeagues = useMemo(() => {
  return CHAMPIONSHIP_LEAGUES.filter((league) => !savedLeagueStatus[league])
}, [savedLeagueStatus])

const readyLeagueHtmlCount = useMemo(() => {
  return CHAMPIONSHIP_LEAGUES.filter((league) =>
    !!String(uploadedLeagueHtmls[league] || "").trim()
  ).length
}, [uploadedLeagueHtmls])

const canExportGeneralHtml = true

const isCurrentRaceComplete = useMemo(() => {
  return CHAMPIONSHIP_LEAGUES.every(
    (league) => savedLeagueStatus[league]
  )
}, [savedLeagueStatus])

const driverChampionship = useMemo<DriverChampionshipRow[]>(() => {
  const map = new Map<string, DriverChampionshipRow>()
  const officialLeagueByDriver = new Map<string, ChampionshipLeagueKey>()

  const savedRaceNumbersByLeague: Record<ChampionshipLeagueKey, number[]> = {
  STAR: [],
  ELITE: [],
  "PRO GOLD": [],
  "PRO SILVER": [],
  "PRO AMA": [],
  AMA: [],
}

for (let raceNumber = 1; raceNumber <= currentRace; raceNumber++) {
  const raceState = championshipState.races[raceNumber]
  if (!raceState) continue

  for (const league of CHAMPIONSHIP_LEAGUES) {
    if (raceState[league]) {
      savedRaceNumbersByLeague[league].push(raceNumber)
    }
  }
}

  for (const league of CHAMPIONSHIP_LEAGUES) {
  for (const pilot of workbenchDriverLeagueMap[league] || []) {
    const key = normalizeDriverNameForChampionship(pilot)
    if (!key) continue
    officialLeagueByDriver.set(key, league)
  }
}

  for (const league of CHAMPIONSHIP_LEAGUES) {
    const pilotsInDrawer = workbenchDriverLeagueMap[league] || []

    for (const pilotName of pilotsInDrawer) {
      const cleanPilotName = String(pilotName || "").trim()
      if (!cleanPilotName) continue

      const key = normalizeDriverNameForChampionship(cleanPilotName)
      if (!key || map.has(key)) continue

      const racePoints: Record<number, number> = {}
const raceResults: Partial<Record<number, ChampionshipRaceCell>> = {}

      map.set(key, {
        pilota: cleanPilotName,
        league,
        baselinePoints: 0,
        racePoints,
        raceResults,
        totalPoints: 0,
        racesCounted: 0,
      })
    }
  }

  for (let raceNumber = 1; raceNumber <= currentRace; raceNumber++) {
  const raceState = championshipState.races[raceNumber]
  if (!raceState) continue

  for (const league of CHAMPIONSHIP_LEAGUES) {
  const lobbyState = raceState[league]
  if (!lobbyState) continue

  for (const snapshot of Object.values(lobbyState)) {
    if (!snapshot || !Array.isArray(snapshot.finalRows)) continue

    const snapshotPointsMapRaw = buildSnapshotRacePointsMap(
  snapshot.finalRows,
  snapshot.bestRaceLap || ""
)

const snapshotPointsMap = snapshotPointsMapRaw

    for (const row of snapshot.finalRows) {
      const pilotName = String(row.pilota || "").trim()
      if (!pilotName) continue

      const key = normalizeDriverNameForChampionship(pilotName)
      if (!key) continue

      const baseCell = buildSavedRaceCell(row, snapshot.bestRaceLap || "")


const resolvedPoints =
  snapshotPointsMap[pilotName] ?? 0

const rawTempo = tempoLikeGt7(row).trim().toUpperCase()

let resolvedStatus: ChampionshipCellStatus | null = baseCell.status

if (rawTempo === "NC") {
  resolvedStatus = "NC"
} else if (rawTempo === "BOX") {
  resolvedStatus = "BOX"
} else if (
  rawTempo === "DNF" ||
  rawTempo === "DNF-I" ||
  rawTempo === "DNFV"
) {
  resolvedStatus = "NC"
} else if (rawTempo === "ASS-I") {
  resolvedStatus = "ASS-I"
} else if (rawTempo === "ASS-G") {
  resolvedStatus = "ASS-G"
} else if (rawTempo === "DNP") {
  resolvedStatus = "DNP"
} else if (rawTempo === "DSQ") {
  resolvedStatus = "DSQ"
}

const cell: ChampionshipRaceCell = {
  ...baseCell,
  status: resolvedStatus,
  position: resolvedStatus ? null : baseCell.position,
  points: resolvedPoints,
}

const existing = map.get(key)

      if (existing) {
  existing.racePoints[raceNumber] = resolvedPoints
  existing.raceResults[raceNumber] = cell
        existing.racesCounted += 1
        existing.league = officialLeagueByDriver.get(key) || league
      } else {
        const racePoints: Record<number, number> = {
  [raceNumber]: resolvedPoints,
}

const raceResults: Partial<Record<number, ChampionshipRaceCell>> = {
  [raceNumber]: cell,
}

        racePoints[raceNumber] = resolvedPoints
raceResults[raceNumber] = cell

                map.set(key, {
          pilota: pilotName,
          league: officialLeagueByDriver.get(key) || league,
          baselinePoints: 0,
          racePoints,
          raceResults,
          totalPoints: 0,
          racesCounted: 1,
        })
      }
    }
  }
}
}

const activeRoundMovementByDriver = new Map<
  string,
  {
    type: MovementType
    fromLeague: ChampionshipLeagueKey
    toLeague: ChampionshipLeagueKey
  }
>()

const roundMovementState = championshipState.roundMovements?.[currentRace] || {}

for (const league of CHAMPIONSHIP_LEAGUES) {
  const entries = roundMovementState[league] || []

  for (const entry of entries) {
    const key = normalizeDriverNameForChampionship(entry.driverName)
    if (!key) continue

    activeRoundMovementByDriver.set(key, {
      type: entry.type,
      fromLeague: entry.fromLeague,
      toLeague: entry.toLeague,
    })
  }
} 

for (const driver of map.values()) {
  const driverKey = normalizeDriverNameForChampionship(driver.pilota)
  const currentOfficialLeague = officialLeagueByDriver.get(driverKey)

  if (currentOfficialLeague) {
    driver.league = currentOfficialLeague
  }

  const currentLeague = normalizeLeagueKey(driver.league)

  const activeMovement = (() => {
  const movementRounds = [5, 4, 3, 2, 1]

  for (const movementRound of movementRounds) {
    if (currentRace < movementRound) continue

    const movementState = championshipState.roundMovements?.[movementRound] || {}

    for (const league of CHAMPIONSHIP_LEAGUES) {
      const entries = movementState[league] || []

      for (const entry of entries) {
        const key = normalizeDriverNameForChampionship(entry.driverName)

        if (key === driverKey) {
          return {
            entry,
            movementRound,
          }
        }
      }
    }
  }

  return null
})()

if (activeMovement) {
  let totalPoints = 0

  for (let raceNumber = 1; raceNumber <= currentRace; raceNumber++) {
    totalPoints += driver.racePoints[raceNumber] || 0

    const movementState =
      championshipState.roundMovements?.[raceNumber] || {}

    let movementForRace: LeagueMovementEntry | null = null

    for (const league of CHAMPIONSHIP_LEAGUES) {
      const entries = movementState[league] || []

      const foundMovement = entries.find(
        (entry) =>
          normalizeDriverNameForChampionship(entry.driverName) === driverKey
      )

      if (foundMovement) {
        movementForRace = foundMovement
        break
      }
    }

    if (movementForRace?.type === "promote") {
      totalPoints = totalPoints * 0.5
    }
  }

  driver.totalPoints = totalPoints
} else {
  driver.totalPoints = Object.values(driver.racePoints).reduce(
    (a, b) => a + b,
    0
  )
}

// RECLAMI INFONDATI:
// -5 punti sulla classifica assoluta per ogni reclamo infondato
let unfoundedClaimsCount = 0

for (let raceNumber = 1; raceNumber <= currentRace; raceNumber++) {
  const raceState = championshipState.races[raceNumber]
  if (!raceState) continue

  const normalizedDriver =
    normalizeDriverNameForChampionship(driver.pilota)

  for (const league of CHAMPIONSHIP_LEAGUES) {
    const lobbyState = raceState[league]
    if (!lobbyState) continue

    for (const snapshot of Object.values(lobbyState)) {
      if (!snapshot) continue

      const hasUnfoundedClaim =
        snapshot.dgUnfoundedPilots?.includes(normalizedDriver) ?? false

      if (hasUnfoundedClaim) {
        unfoundedClaimsCount += 1
      }
    }
  }
}

driver.totalPoints -= unfoundedClaimsCount * 5

// UTILIZZO ADESIVI NON AUTORIZZATI:
// -3 punti sulla classifica assoluta per ogni segnalazione
let unauthorizedStickersCount = 0

for (let raceNumber = 1; raceNumber <= currentRace; raceNumber++) {
  const raceState = championshipState.races[raceNumber]
  if (!raceState) continue

  const normalizedDriver =
    normalizeDriverNameForChampionship(driver.pilota)

  for (const league of CHAMPIONSHIP_LEAGUES) {
    const lobbyState = raceState[league]
    if (!lobbyState) continue

    for (const snapshot of Object.values(lobbyState)) {
      if (!snapshot) continue

      const hasUnauthorizedStickers = (snapshot.finalRows || []).some((row) => {
        const key = getPrtRowStableKey(row.sourcePosGara)

        return (
          normalizeDriverNameForChampionship(row.pilota) === normalizedDriver &&
          (snapshot.dgMeasureTypes?.[key] === "S" ||
            snapshot.dgMeasureTypes?.[key] === "P_S") &&
          snapshot.dgSpecialMeasures?.[key] === "UNAUTHORIZED_STICKERS"
        )
      })

      if (hasUnauthorizedStickers) {
        unauthorizedStickersCount += 1
      }
    }
  }
}

driver.totalPoints -= unauthorizedStickersCount * 3
}
// Frecce storiche promo/retro: solo grafica, non modifica punti
for (const movementRound of [1, 2, 3, 4, 5]) {
  if (movementRound > currentRace) continue

  const historicalRoundMovementState =
    championshipState.roundMovements?.[movementRound] || {}

  for (const league of CHAMPIONSHIP_LEAGUES) {
    const entries = historicalRoundMovementState[league] || []

    for (const entry of entries) {
      const key = normalizeDriverNameForChampionship(entry.driverName)
      if (!key) continue

      const driver = map.get(key)
      const cell = driver?.raceResults[movementRound]

      if (!driver || !cell) continue

      driver.raceResults[movementRound] = {
        ...cell,
        specialMovement: entry.type,
      }
    }
  }
}

const activeDrawerDrivers = new Set(
  CHAMPIONSHIP_LEAGUES.flatMap((league) =>
    (workbenchDriverLeagueMap[league] || []).map((pilot) =>
      normalizeDriverNameForChampionship(pilot)
    )
  )
)

return Array.from(map.values())
  .filter((driver) => {
    const driverKey = normalizeDriverNameForChampionship(driver.pilota)
    return activeDrawerDrivers.has(driverKey)
  })
  .sort((a, b) => {
    // 1. Prima regola: punti totali
    if (b.totalPoints !== a.totalPoints) {
      return b.totalPoints - a.totalPoints
    }

    // 1B. A parità di punti, chi ha già un risultato salvato
//     precede chi deve ancora disputare la gara.
//     Vale anche per ASS-I / ASS-G.
const aHasSavedResult = Object.keys(a.raceResults).length > 0
const bHasSavedResult = Object.keys(b.raceResults).length > 0

if (aHasSavedResult !== bHasSavedResult) {
  return aHasSavedResult ? -1 : 1
}

// 1C. Tra piloti che hanno già corso, un piazzamento valido
//     precede un risultato senza posizione (ASS-I / ASS-G ecc.).
const aHasValidPosition = Object.values(a.raceResults).some(
  (result) => result?.position != null
)

const bHasValidPosition = Object.values(b.raceResults).some(
  (result) => result?.position != null
)

if (aHasValidPosition !== bHasValidPosition) {
  return aHasValidPosition ? -1 : 1
}

// 1D. A parità di punti e senza piazzamento valido,
//     ordina gli stati a 0 punti secondo priorità UNION:
// BOX → NC → ASS-G (arancione) → ASS-I (rosso).
const getZeroPointsStatusPriority = (driver: DriverChampionshipRow) => {
  const results = Object.values(driver.raceResults)

  const hasAssG = results.some(
    (result) => result?.status === "ASS-G"
  )

  const hasBox = results.some(
    (result) => result?.status === "BOX"
  )

  const hasNc = results.some(
    (result) => result?.status === "NC"
  )

  const hasAssI = results.some(
    (result) => result?.status === "ASS-I"
  )

  if (hasBox) return 0
if (hasNc) return 1
if (hasAssG) return 2
if (hasAssI) return 3

  return 4
}

const aZeroStatusPriority = getZeroPointsStatusPriority(a)
const bZeroStatusPriority = getZeroPointsStatusPriority(b)

if (
  a.totalPoints === 0 &&
  b.totalPoints === 0 &&
  aZeroStatusPriority !== bZeroStatusPriority
) {
  return aZeroStatusPriority - bZeroStatusPriority
}

    // 2. Al termine di Gara 5 entra in vigore lo spareggio ufficiale UNION:
    //    maggior numero di 1° posti, poi 2° posti, poi 3° posti, ecc.
    if (currentRace === 5) {
      for (let position = 1; position <= 14; position++) {
        let aCount = 0
        let bCount = 0

        for (let raceNumber = 1; raceNumber <= 5; raceNumber++) {
          if (a.raceResults[raceNumber]?.position === position) aCount++
          if (b.raceResults[raceNumber]?.position === position) bCount++
        }

        if (bCount !== aCount) {
          return bCount - aCount
        }
      }
    }

    
    // GARA 5: ulteriore spareggio sul totale PP + GV
    // di tutte le gare disputate.
    if (currentRace === 5) {
      const countBonuses = (driver: DriverChampionshipRow) =>
        Object.values(driver.raceResults).reduce(
          (total, result) =>
            total + (result?.pp ? 1 : 0) + (result?.gv ? 1 : 0),
          0
        )

      const aBonuses = countBonuses(a)
      const bBonuses = countBonuses(b)

      if (aBonuses !== bBonuses) {
        return bBonuses - aBonuses
      }
    }

    
    // 3. G1-G4: criterio neutro.
    //    Dopo G5 resta anche come ultimo fallback in caso di storico identico.
    return a.pilota.localeCompare(b.pilota, "it", { sensitivity: "base" })
  })
}, [championshipState, currentRace, workbenchDriverLeagueMap])

const championshipDriversCount = useMemo(() => {
  return driverChampionship.length
}, [driverChampionship])

const championshipRacesIncludedLabel = useMemo(() => {
  return `Gare 1-${currentRace}`
}, [currentRace])

const driverChampionshipByLeague = useMemo(() => {
  return {
    STAR: driverChampionship.filter((driver) => driver.league === "STAR"),
    ELITE: driverChampionship.filter((driver) => driver.league === "ELITE"),
    "PRO GOLD": driverChampionship.filter((driver) => driver.league === "PRO GOLD"),
    "PRO SILVER": driverChampionship.filter((driver) => driver.league === "PRO SILVER"),
    "PRO AMA": driverChampionship.filter((driver) => driver.league === "PRO AMA"),
    AMA: driverChampionship.filter((driver) => driver.league === "AMA"),
  }
}, [driverChampionship])

function getDefinitiveRowsForSnapshot(
  snapshot: SavedLeagueSnapshot
): DisplayRow[] {
  const savedRows = snapshot.finalRows || []

  const existingKeys = new Set(
    savedRows.map((row) =>
      normalizeDriverNameForChampionship(row.pilota)
    )
  )

  const missingPilots = (snapshot.expectedDrivers || []).filter(
    (pilot) => {
      const key = normalizeDriverNameForChampionship(pilot)

      return key && !existingKeys.has(key)
    }
  )

  const dnpRows = missingPilots.map((pilot, index) =>
    createDnpDisplayRow(
      pilot,
      savedRows.length + index + 1
    )
  )

  return [...savedRows, ...dnpRows]
}

const finalRowsWithDnp = useMemo<DisplayRow[]>(() => {
  const raceLeague = normalizeLeagueKey(effectiveLega) || selectedLeague
  const expectedLobbyPilots = expectedLobbyDrivers

  const existingKeys = new Set(
    finalRows.map((row) => normalizeDriverNameForChampionship(row.pilota))
  )

  const recoveredDsqRows: DisplayRow[] = []

  const existingKeysAfterDsq = new Set([
    ...Array.from(existingKeys),
    ...recoveredDsqRows.map((row) =>
      normalizeDriverNameForChampionship(row.pilota)
    ),
  ])
  
  const missingPilots = expectedLobbyPilots.filter((pilot) => {
  const key = normalizeDriverNameForChampionship(pilot)

  return (
    key &&
    !existingKeysAfterDsq.has(key)
  )
})

  const dnpRows = missingPilots.map((pilot, index) =>
    createDnpDisplayRow(
      pilot,
      finalRows.length + recoveredDsqRows.length + index + 1
    )
  )

  return [...finalRows, ...recoveredDsqRows, ...dnpRows]
}, [
  finalRows,
  driverChampionship,
  currentRace,
  expectedLobbyDrivers,
  effectiveLega,
  selectedLeague,
  currentRoundMovements,
])

function exportRaceDgJson() {
  const leagueForFile = normalizeLeagueKey(effectiveLega) || selectedLeague

  const dgRows = finalRows.flatMap((row) => {
  const rowKey = getPrtRowStableKey(row.sourcePosGara)
const penaltySeconds = penalties[rowKey] || 0

  if (penaltySeconds <= 0) {
    return []
  }

  return [
    {
      pilot: row.pilota,
      seconds: penaltySeconds,
      sanction: `+${penaltySeconds} sec`,
      type: "time",
    },
  ]
})

  if (!dgRows.length) {
    alert("Nessun provvedimento DG da esportare")
    return false
  }

  const blob = new Blob([JSON.stringify(dgRows, null, 2)], {
    type: "application/json;charset=utf-8",
  })

  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")

  a.href = url
  a.download = `${selectedLobby}-dg.json`

  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)

  URL.revokeObjectURL(url)

  alert(`File ${leagueForFile}-dg.json esportato correttamente`)

  return true
}

async function generateDefinitiveZip() {
  if (exporting) return

  const raceNumber = definitiveExportRace
  const league = definitiveExportLeague
  const savedLobbies = getDefinitiveSavedLobbies(raceNumber, league)

  if (savedLobbies.length === 0) {
    setError("Nessuna lobby salvata per la gara e la lega selezionate.")
    return
  }

  setExporting(true)
  setError("")

  try {
    const zip = new JSZip()
    const leagueName = league.replace(/\s+/g, "_")

    for (const item of savedLobbies) {
      const pngBlob = await renderDefinitiveLobby(item, raceNumber)

      zip.file(
        `${item.lobby}.png`,
        pngBlob
      )
    }

    const zipBlob = await zip.generateAsync({ type: "blob" })
    const url = URL.createObjectURL(zipBlob)

    const link = document.createElement("a")
    link.href = url
    link.download =
      `UNION_GARA${raceNumber}_${leagueName}_DEFINITIVE.zip`

    document.body.appendChild(link)
    link.click()
    link.remove()

    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setShowDefinitiveExportModal(false)
  } catch (error: unknown) {
    setError(
      `Errore esportazione definitive: ${
        error instanceof Error ? error.message : String(error)
      }`
    )
  } finally {
    setDefinitiveRenderData(null)
    setExporting(false)
  }
}

async function downloadSingleProvisionalPng() {
  if (exporting) return

  const raceNumber = provisionalExportRace
  const lobby = provisionalExportLobby

  const league = UNION_RANKS.find((rank) =>
    UNION_LOBBIES_BY_RANK[rank].some(
      (l) => l === lobby
    )
  )

  if (!league) {
    setError(`Lega non trovata per ${lobby}.`)
    return
  }

  const snapshot =
    championshipState.races[raceNumber]?.[league]?.[lobby]

  if (!snapshot || !snapshot.finalRows?.length) {
    setError(
      `Nessuna classifica salvata per Gara ${raceNumber}, ${lobby}.`
    )
    return
  }

  setExporting(true)
  setError("")

  try {
    const pngBlob = await renderProvisionalLobby(
      { lobby, league, snapshot },
      raceNumber
    )

    const url = URL.createObjectURL(pngBlob)
    const link = document.createElement("a")

    link.href = url
    link.download =
      `${lobby}_${league.replace(/\s+/g, "_")}_PROVVISORIA.png`

    document.body.appendChild(link)
    link.click()
    link.remove()

    setTimeout(() => URL.revokeObjectURL(url), 1000)

    setShowProvisionalExportModal(false)
  } catch (error: unknown) {
    setError(
      `Errore esportazione lobby: ${
        error instanceof Error ? error.message : String(error)
      }`
    )
  } finally {
    setProvisionalRenderData(null)
    setExporting(false)
  }
}

async function generateProvisionalZip() {
  if (exporting) return

  const raceNumber = provisionalExportRace
  const day = provisionalExportDay as keyof typeof UNION_PROVISIONAL_DAYS

  const savedLobbies = getProvisionalSavedLobbies(raceNumber, day)

  if (savedLobbies.length === 0) {
    setError("Nessuna lobby salvata per la gara e il giorno selezionati.")
    return
  }

  setExporting(true)
  setError("")

  try {
    const zip = new JSZip()

    const dayNames: Record<string, string> = {
      lunedi: "Lunedi",
      martedi: "Martedi",
      mercoledi: "Mercoledi",
      giovedi: "Giovedi",
      venerdi: "Venerdi",
    }

    const dayFolder = zip.folder(dayNames[day])

    if (!dayFolder) {
      throw new Error("Impossibile creare la cartella ZIP.")
    }

    for (const item of savedLobbies) {
      const pngBlob = await renderProvisionalLobby(item, raceNumber)

      const leagueName = item.league.replace(/\s+/g, "_")

dayFolder.file(
  `${item.lobby}_${leagueName}_PROVVISORIA.png`,
  pngBlob
)
    }

    const zipBlob = await zip.generateAsync({ type: "blob" })
    const url = URL.createObjectURL(zipBlob)

    const link = document.createElement("a")
    link.href = url
    link.download =
      `UNION_GARA${raceNumber}_${dayNames[day].toUpperCase()}_PROVVISORIE.zip`

    document.body.appendChild(link)
    link.click()
    link.remove()

    setTimeout(() => URL.revokeObjectURL(url), 1000)

    setShowProvisionalExportModal(false)
  } catch (error: any) {
    setError(
      `Errore esportazione provvisorie: ${String(error?.message || error)}`
    )
  } finally {
    setProvisionalRenderData(null)
    setExporting(false)
  }
}

async function renderProvisionalLobby(
  item: {
    lobby: string
    league: UnionRankKey
    snapshot: SavedLeagueSnapshot
  },
  raceNumber: number
): Promise<Blob> {
  setProvisionalRenderData({
    lobby: item.lobby,
    league: item.league,
    snapshot: item.snapshot,
    raceNumber,
  })

  // Attendiamo che React aggiorni il contenitore PNG.
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve())
    })
  })

  return captureProvisionalPng()
}

async function captureProvisionalPng(): Promise<Blob> {
  const element = provisionalExportRef.current

  if (!element || !element.firstElementChild) {
    throw new Error("Nessuna classifica provvisoria disponibile per l'esportazione.")
  }

  const dataUrl = await toPng(element, {
    cacheBust: true,
    pixelRatio: 2,
    width: 1920,
    height: 1080,
    canvasWidth: 1920,
    canvasHeight: 1080,
    backgroundColor: "#07080c",
    style: {
      transform: "scale(1)",
      transformOrigin: "top left",
    },
  })

  const response = await fetch(dataUrl)
  return response.blob()
}

async function renderDefinitiveLobby(
  item: {
    lobby: string
    league: ChampionshipLeagueKey
    snapshot: SavedLeagueSnapshot
  },
  raceNumber: number
): Promise<Blob> {
  setDefinitiveRenderData({
    lobby: item.lobby,
    league: item.league,
    snapshot: item.snapshot,
    raceNumber,
  })

  // Attendiamo il rendering della lobby selezionata.
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve())
    })
  })

  return captureDefinitivePng()
}

async function captureDefinitivePng(): Promise<Blob> {
  const element = definitiveExportRef.current

  if (!element || !element.firstElementChild) {
    throw new Error(
      "Nessuna classifica definitiva disponibile per l'esportazione."
    )
  }

  const dataUrl = await toPng(element, {
    cacheBust: true,
    pixelRatio: 2,
    width: 1920,
    height: 1080,
    canvasWidth: 1920,
    canvasHeight: 1080,
    backgroundColor: "#07080c",
    style: {
      transform: "scale(1)",
      transformOrigin: "top left",
    },
  })

  const response = await fetch(dataUrl)
  return response.blob()
}

async function performExportTablePng(
  options?: {
    filename?: string
    provisional?: boolean
  }
) {
  if (!exportRef.current || finalRows.length === 0 || exporting) return

  try {
    setExporting(true)
    await new Promise((resolve) => setTimeout(resolve, 140))

    const dataUrl = await toPng(exportRef.current, {
      cacheBust: true,
      pixelRatio: 2,
      width: 1920,
      height: 1080,
      canvasWidth: 1920,
      canvasHeight: 1080,
      backgroundColor: "#07080c",
      style: {
        transform: "scale(1)",
        transformOrigin: "top left",
      },
    })

    const link = document.createElement("a")
    link.download = options?.filename || `${selectedLobby}.png`
    link.href = dataUrl
    link.click()

    // JSON DG temporaneamente disattivato
    // exportRaceDgJson()

  } catch (e: any) {
    setError(`Errore esportazione PNG: ${String(e?.message || e)}`)
  } finally {
    setExporting(false)
  }
}

  async function downloadChampionshipHtmlExport() {
  const exportNode = championshipHtmlExportRef.current
  if (!exportNode) {
    setError("Nodo HTML classifica non disponibile.")
    return
  }

  const leagueForFile = normalizeLeagueKey(effectiveLega) || selectedLeague

  setLoadingLeagueHtmls((prev) => ({
    ...prev,
    [leagueForFile]: true,
  }))

  try {
    const clone = exportNode.cloneNode(true) as HTMLDivElement

    clone
      .querySelectorAll("[data-html-export-hide='true']")
      .forEach((el) => el.remove())

    const images = Array.from(clone.querySelectorAll("img"))
    for (const img of images) {
      const originalSrc = img.getAttribute("src") || ""
      if (!originalSrc) continue

      try {
        const absoluteSrc = new URL(originalSrc, window.location.origin).href
        const response = await fetch(absoluteSrc)
        const blob = await response.blob()

        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onloadend = () => resolve(String(reader.result))
          reader.onerror = reject
          reader.readAsDataURL(blob)
        })

        img.setAttribute("src", dataUrl)
      } catch {
        // lascia src originale
      }
    }

    const exportHtml = clone.outerHTML

    const exportDate = new Date().toLocaleString("it-IT", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })

    const html = `<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=0.6, minimum-scale=0.4, maximum-scale=5, user-scalable=yes" />
  <title>Classifica Generale Piloti - ${leagueForFile}</title>
  <style>
    * { box-sizing: border-box; }

    html, body {
      margin: 0;
      padding: 0;
      min-height: 100%;
      background:
        radial-gradient(1200px 600px at 15% 10%, rgba(255,215,0,0.14), transparent 50%),
        radial-gradient(900px 500px at 85% 20%, rgba(160,90,255,0.16), transparent 50%),
        linear-gradient(180deg, #0b0d12 0%, #07080c 100%);
      color: white;
      font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif;
    }

    body {
      padding: 24px;
    }

    .championship-html-export-shell {
      width: 100%;
      max-width: 1680px;
      margin: 0 auto;
      display: grid;
      gap: 16px;
    }

    .championship-html-export-footer {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      padding: 8px 4px 0 4px;
      font-size: 12px;
      color: rgba(255,255,255,0.58);
      letter-spacing: 0.2px;
    }

    @media (max-width: 700px) {
  html,
body {
  width: 100%;
  min-width: 0;
  overflow-x: auto;
  overflow-y: auto;
}

  body {
    padding: 8px;
  }

  .championship-html-export-shell {
    width: 1260px;
    min-width: 1260px;
    max-width: none;
    margin: 0;
  }

  .championship-html-export-root {
    width: 1260px !important;
    min-width: 1260px !important;
    max-width: none !important;
    margin: 0 !important;
  }

  .championship-html-export-root [style*="overflow-x"] {
    overflow-x: visible !important;
    overflow-y: visible !important;
  }

  .championship-html-export-root table {
    width: 100% !important;
    min-width: 1220px !important;
  }

  .championship-html-export-root > div:first-child {
  display: flex !important;
  flex-wrap: wrap !important;
  align-items: flex-start !important;
  gap: 8px !important;
}.championship-html-export-root > div:first-child,
.championship-html-export-root [style*="justify-content: space-between"] {
  flex-wrap: wrap !important;
  align-items: flex-start !important;
  gap: 8px !important;
}

.championship-html-export-root div,
.championship-html-export-root span {
  white-space: normal !important;
}

.championship-html-export-root img + div,
.championship-html-export-root div:has(img) {
  max-width: 100% !important;
}
}

@media (max-width: 700px) {
  #splashScreen img {
    object-fit: contain;
    background: black;
  }

  #splashText {
    font-size: 24px;
    letter-spacing: 2px;
    top: 10%;
    padding: 0 10px;
  }
}

    @media print {
      html, body {
        background: #0b0d12;
      }

      body {
        padding: 0;
      }

      .championship-html-export-shell {
        max-width: none;
        gap: 12px;
      }
    }
  </style>
</head>
<body>
  <div class="championship-html-export-shell">
    ${exportHtml}
    <div class="championship-html-export-footer">
      <div>Classifica generale piloti • Lega ${leagueForFile}</div>
      <div>${exportDate}</div>
    </div>
  </div>
</body>
</html>`

    setUploadedLeagueHtmls((prev) => {
      const next = {
        ...prev,
        [leagueForFile]: html,
      }

      console.log("SALVATO HTML LEGA:", leagueForFile, Object.keys(next))
      return next
    })

    const blob = new Blob([html], { type: "text/html;charset=utf-8" })
    const url = URL.createObjectURL(blob)

    try {
      const a = document.createElement("a")
      a.href = url
      a.download = `classifica_generale_${leagueForFile.toLowerCase()}.html`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
    } finally {
      URL.revokeObjectURL(url)
    }
  } catch (e: any) {
    setError(`Errore export HTML classifica: ${String(e?.message || e)}`)
  } finally {
    setLoadingLeagueHtmls((prev) => ({
      ...prev,
      [leagueForFile]: false,
    }))
  }
}

async function downloadChampionshipGeneralHtmlExport(
  preview = false,
  showProvisionalInExport = true,
  officialRaceForExport: number | null = null,
  showFinalistsInExport = false,
  finalistsSource: "provisional" | "definitive" = "provisional",
  showFinalResultsInExport = false,
  showStatisticsInExport = false,
  showSuperfinalsInExport = false
) {
  const latestSavedRace =
  officialRaceForExport !== null
    ? officialRaceForExport
    : [1, 2, 3, 4, 5]
        .filter((raceNumber) => {
          const raceState = championshipState.races[raceNumber]
          if (!raceState) return false

          return CHAMPIONSHIP_LEAGUES.some((league) => {
            const lobbyState = raceState[league]
            if (!lobbyState) return false

            return Object.values(lobbyState).some((snapshot) => !!snapshot)
          })
        })
        .pop() ?? 1
  
  // UNION FINALI - Classifiche Gara 5 per i 14 finalisti
  // Non utilizza la gara ufficiale scelta per il portale.
  const unionFinalistsByLeague: Partial<
    Record<ChampionshipLeagueKey, DriverChampionshipRow[]>
  > = {}

  

if (showFinalistsInExport && currentRace === 5) {
  for (const league of CHAMPIONSHIP_LEAGUES) {
    const excluded = new Set(
      (unionFinalistsExcluded[league] || []).map(
        normalizeDriverLookupName
      )
    )

    unionFinalistsByLeague[league] = (
      driverChampionshipByLeague[league] || []
    )
      .map((driver, index) => ({
        ...driver,
        originalPosition: index + 1,
        team:
          driverTeamOverrides[driver.pilota] ||
          getUnionDriverTeamCode(driver.pilota) ||
          "—",
      }))
      .filter(
        (driver) =>
          !excluded.has(normalizeDriverLookupName(driver.pilota))
      )
      .slice(0, 14)
  }
}


        const savedPages: Partial<Record<ChampionshipLeagueKey, string>> = {}

  for (const league of CHAMPIONSHIP_LEAGUES) {
    const html = String(
  (
    officialRaceForExport !== null
  ? unionOfficialLeagueHtmls[league]
  : uploadedLeagueHtmls[league]
  ) || ""
).trim()
    if (html) {
      savedPages[league] = html
    }
  }

  const savedLeagues = CHAMPIONSHIP_LEAGUES.filter(
    (league) => !!String(savedPages[league] || "").trim()
  )


  const isMovementRoundForHtml = Object.values(
  championshipState.roundMovements?.[currentRace] || {}
).some((entries) => entries.length > 0)

  type LeagueMovementItem = {
  driverName: string
  fromLeague: ChampionshipLeagueKey
  toLeague: ChampionshipLeagueKey
}

type LeagueMovementSummary = {
  promotedIn: LeagueMovementItem[]
  relegatedFrom: LeagueMovementItem[]
  promotedFrom: LeagueMovementItem[]
  relegatedIn: LeagueMovementItem[]
}

const createEmptyMovementSummary = (): LeagueMovementSummary => ({
  promotedIn: [],
  relegatedFrom: [],
  promotedFrom: [],
  relegatedIn: [],
})

const movementSummaryByLeague: Record<
  ChampionshipLeagueKey,
  LeagueMovementSummary
> = {
  STAR: createEmptyMovementSummary(),
  ELITE: createEmptyMovementSummary(),
  "PRO GOLD": createEmptyMovementSummary(),
  "PRO SILVER": createEmptyMovementSummary(),
  "PRO AMA": createEmptyMovementSummary(),
  AMA: createEmptyMovementSummary(),
}

  if (isMovementRoundForHtml) {
  const roundMovementState =
    championshipState.roundMovements?.[currentRace] || {}

  for (const sourceLeague of CHAMPIONSHIP_LEAGUES) {
    const entries = roundMovementState[sourceLeague] || []

    for (const entry of entries) {
      if (entry.fromLeague === entry.toLeague) continue

      const movementData = {
  driverName: entry.driverName,
  fromLeague: entry.fromLeague,
  toLeague: entry.toLeague,
}

if (entry.type === "promote") {
  movementSummaryByLeague[entry.fromLeague].promotedIn.push(movementData)
  movementSummaryByLeague[entry.toLeague].promotedFrom.push(movementData)
}

if (entry.type === "relegate") {
  movementSummaryByLeague[entry.fromLeague].relegatedIn.push(movementData)
  movementSummaryByLeague[entry.toLeague].relegatedFrom.push(movementData)
}
    }
  }
}

const logoDataUrl = "/union-logo.png"

const splashDataUrl = "/union-splash.webp"

const splashMobileDataUrl = "/union-splash-mobile.webp"

  const pagesJson = JSON.stringify(savedPages).replace(/<\/script/gi, "<\\/script")
  // UNION FINALI - Dati dei finalisti per il portale
const unionFinalistsJson = JSON.stringify(
  unionFinalistsByLeague
).replace(/<\/script/gi, "<\\/script")

const unionFinalistCarsJson = JSON.stringify(
  championshipState.driverCars
).replace(/<\/script/gi, "<\\/script")

  const movementSummaryJson = JSON.stringify(movementSummaryByLeague).replace(
    /<\/script/gi,
    "<\\/script"
  )

  const exportDate = new Date().toLocaleString("it-IT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })

  const tabsHtml = CHAMPIONSHIP_LEAGUES.map((league) => {
    const hasPage = !!String(savedPages[league] || "").trim()
    return `
      <button
        class="tab-btn ${hasPage ? "saved preloaded" : ""}"
        data-league="${league}"
        ${hasPage ? "" : "disabled"}
        title="${hasPage ? `Apri ${league}` : `${league} non salvata`}"
      >
        ${hasPage ? `${league} ✅` : `${league} —`}
      </button>
    `
  }).join("")

  const html = `<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="UTF-8" />
  <meta
  name="viewport"
  content="width=device-width, initial-scale=0.5, minimum-scale=0.5, maximum-scale=3, user-scalable=yes, viewport-fit=cover"
/>
  <title>UNION 2026 - Portale Classifiche</title>
  <link href="https://fonts.googleapis.com/css2?family=Orbitron:wght@700;900&display=swap" rel="stylesheet">

  
  <style>
  @font-face {
  font-family: 'VampireWars';
  src: url('/fonts/VampireWars.ttf') format('truetype');
  font-weight: normal;
  font-style: normal;
  font-display: swap;
}

    * { box-sizing: border-box; }

    html, body {
      margin: 0;
      padding: 0;
      min-height: 100%;
      background:
        radial-gradient(1200px 600px at 15% 10%, rgba(255,215,0,0.14), transparent 50%),
        radial-gradient(900px 500px at 85% 20%, rgba(160,90,255,0.16), transparent 50%),
        linear-gradient(180deg, #0b0d12 0%, #07080c 100%);
      color: white;
      font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
      text-rendering: optimizeLegibility;
    }

    body {
      padding: 24px;
    }

    .shell {
      width: 100%;
      max-width: 1680px;
      margin: 0 auto;
      display: grid;
      gap: 18px;
    }

    .hero {
      position: relative;
      overflow: hidden;
      border-radius: 24px;
      border: 1px solid rgba(255,255,255,0.10);
      background:
        radial-gradient(900px 240px at 10% 10%, rgba(255,215,0,0.16), transparent 60%),
        radial-gradient(700px 240px at 90% 0%, rgba(160,90,255,0.18), transparent 55%),
        linear-gradient(180deg, rgba(255,255,255,0.06), rgba(255,255,255,0.03));
      box-shadow: 0 14px 60px rgba(0,0,0,0.45);
      padding: 22px;
      display: grid;
      gap: 18px;
    }

    .hero-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 18px;
      flex-wrap: wrap;
    }

    .hero-title-wrap {
      display: grid;
      gap: 8px;
      min-width: 0;
    }

    .hero-title {
      font-size: 34px;
      font-weight: 900;
      letter-spacing: 0.4px;
      text-transform: uppercase;
      line-height: 1.02;
      text-shadow: 0 0 18px rgba(255,215,0,0.22);
    }

    .hero-subtitle {
      font-size: 14px;
      opacity: 0.82;
      line-height: 1.4;
    }

    .hero-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 7px 12px;
      border-radius: 999px;
      border: 1px solid rgba(255,255,255,0.14);
      background: rgba(255,255,255,0.06);
      font-size: 12px;
      font-weight: 900;
      letter-spacing: 0.55px;
      text-transform: uppercase;
      white-space: nowrap;
      width: fit-content;
    }

    .hero-logo {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.union-special-buttons {
  display:flex;
  flex-direction:column;
  align-items:center;
  justify-content:center;
  gap:10px;
  margin-right:30px;
}

.union-special-buttons:not(:has(button)) {
  display:none;
}

.union-special-buttons-row {
  display:flex;
  align-items:center;
  justify-content:center;
  gap:16px;
}

.union-special-buttons-row:not(:has(button)) {
  display:none;
}

.hero-logo .union-special-btn {
  position:static;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  box-sizing:border-box;
  width:320px;
  height:54px;
  min-height:0;
  margin:0;
  padding:0 12px;
  font-family:inherit;
  font-size:19px;
  font-weight:1000;
  letter-spacing:0.6px;
  white-space:nowrap;
  cursor:pointer;
  border-radius:16px;
  transition:filter .25s ease;
}

.hero-logo .union-special-btn:hover {
  filter:brightness(1.2);
}

@media (max-width:1100px) {
  .union-special-buttons {
    gap:6px;
    margin-right:10px;
  }

  .union-special-buttons-row {
    gap:8px;
  }

  .hero-logo .union-special-btn {
    width:210px;
    height:38px;
    font-size:12px;
    border-radius:10px;
  }
}

@media (orientation:landscape) and (pointer:coarse) {
  .hero .hero-top {
    flex-wrap:nowrap;
    align-items:center;
  }

  .hero .hero-title-wrap {
    flex:1;
    min-width:0;
  }

  .hero .hero-title {
    font-size:clamp(16px,2.4vw,28px);
  }

  .hero .hero-logo {
    flex-shrink:0;
  }

  .hero-logo .union-special-btn {
    width:clamp(120px,17vw,210px);
    height:38px;
    font-size:clamp(9px,1.15vw,12px);
    white-space:normal;
    text-align:center;
  }

  .hero .hero-logo img {
    height:82px;
  }
}

@media (orientation:portrait) and (pointer:coarse) {
  .hero:has(.union-special-btn) {
    position:relative;
  }

  .hero:has(.union-special-btn) .hero-top {
    display:flex;
    flex-direction:column;
    align-items:stretch;
    gap:14px;
  }

  .hero:has(.union-special-btn) .hero-title-wrap {
    padding-right:90px;
  }

  .hero:has(.union-special-btn) .hero-logo {
    width:100%;
  }

  .hero:has(.union-special-btn) .hero-logo img {
    position:absolute;
    top:16px;
    right:16px;
    height:82px;
    width:auto;
  }

  .union-special-buttons {
    width:100%;
    margin:0;
    gap:8px;
  }

  .union-special-buttons-row {
    width:100%;
    gap:12px;
  }

  .hero-logo .union-special-btn {
    width:calc((100% - 12px) / 2);
    height:42px;
    padding:0 8px;
    font-size:14px;
    border-radius:10px;
    white-space:normal;
    text-align:center;
  }
}

            /* UNION - Schede giornate provvisorie */
    .union-provisional-days {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 10px;
      margin-bottom: 20px;
    }

    .union-provisional-day {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 5px;
      min-width: 0;
      padding: 15px 8px;
      border: 1px solid rgba(90, 140, 240, 0.45);
      border-radius: 12px;
      background: rgba(20, 45, 105, 0.35);
      color: #dce7ff;
      font-family: inherit;
      font-size: 12px;
      font-weight: 900;
      letter-spacing: 0.6px;
      cursor: pointer;
      transition: background 0.2s, border-color 0.2s;
    }

    .union-provisional-day-date {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.3px;
      opacity: 0.85;
    }

    .union-provisional-day.active {
      background: linear-gradient(135deg, #09266f, #1646b2);
      border-color: #558dff;
      color: #ffffff;
      box-shadow: 0 0 16px rgba(45, 105, 235, 0.30);
    }

    .union-provisional-day:disabled {
      background: rgba(255, 255, 255, 0.035);
      border-color: rgba(255, 255, 255, 0.10);
      color: #858b9c;
      opacity: 1;
      cursor: not-allowed;
      box-shadow: none;
    }

    .union-provisional-day:not(:disabled):not(.active):hover {
      background: rgba(35, 80, 175, 0.50);
      border-color: rgba(100, 160, 255, 0.75);
    }

    @media (max-width: 700px) {
      .union-provisional-days {
        grid-template-columns: repeat(5, minmax(85px, 1fr));
        gap: 7px;
        overflow-x: auto;
        padding-bottom: 6px;
      }

      .union-provisional-day {
        padding: 12px 5px;
        font-size: 10px;
        letter-spacing: 0;
      }

      .union-provisional-day-date {
        font-size: 10px;
      }
    }

    /* UNION - Finestra classifiche provvisorie */
    .union-provisional-overlay[hidden] {
      display: none !important;
    }

    .union-provisional-overlay {
      position: fixed;
      inset: 0;
      z-index: 99999;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      box-sizing: border-box;
      background: rgba(0, 0, 0, 0.82);
      backdrop-filter: blur(8px);
    }

    .union-provisional-modal {
      display: flex;
      flex-direction: column;
      width: min(1100px, 100%);
      max-height: calc(100dvh - 40px);
      overflow: hidden;
      border: 1px solid rgba(65, 110, 215, 0.55);
      border-radius: 20px;
      background: linear-gradient(
        145deg,
        #11172b 0%,
        #080c17 65%,
        #070914 100%
      );
      box-shadow:
        0 0 50px rgba(0, 0, 0, 0.65),
        0 0 35px rgba(25, 65, 170, 0.20);
      color: #ffffff;
    }

    .union-provisional-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
      padding: 24px 28px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.10);
      background: linear-gradient(
        90deg,
        rgba(9, 31, 99, 0.55),
        rgba(20, 12, 42, 0.35)
      );
    }

    /* UNION - Logo e intestazione provvisorie */
    .union-provisional-brand {
      display: flex;
      align-items: center;
      gap: 22px;
      min-width: 0;
    }

    .union-provisional-logo {
      width: 90px;
      height: 100px;
      object-fit: contain;
      flex-shrink: 0;
      filter: drop-shadow(0 0 12px rgba(255, 215, 0, 0.25));
    }

    @media (max-width: 700px) {
      .union-provisional-brand {
        gap: 12px;
      }

      .union-provisional-logo {
        width: 55px;
        height: 65px;
      }
    }

    @media (max-height: 500px) and (orientation: landscape) {
      .union-provisional-logo {
        width: 45px;
        height: 50px;
      }
    }

    .union-provisional-heading {
      min-width: 0;
    }

    .union-provisional-kicker {
      margin-bottom: 8px;
      color: #9abaff;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 1.2px;
    }

    .union-provisional-heading h2 {
      margin: 0;
      font-size: clamp(20px, 3vw, 29px);
      font-weight: 900;
      letter-spacing: 0.5px;
      line-height: 1.2;
    }

    .union-provisional-circuit {
      margin-top: 9px;
      color: #b8c5e6;
      font-size: 13px;
      font-weight: 700;
    }

    .union-provisional-close {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      width: 42px;
      height: 42px;
            border: 1px solid rgba(255, 255, 255, 0.22);
      border-radius: 12px;
    }

    
/* UNION - Data aggiornamento classifiche provvisorie */
.union-provisional-button-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  margin-right: 20px;
}

.hero-logo .union-provisional-button-wrap .union-provisional-btn {
  margin-right: 0;
}



.union-provisional-updated {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: #e4c46e;
  font-size: 11px;
  font-weight: 700;
  font-style: italic;
  letter-spacing: 0.4px;
  text-align: center;
  white-space: nowrap;
  text-shadow: 0 0 10px rgba(220, 175, 55, 0.25);
}



@media (max-width: 1100px) and (orientation: portrait) {
  .hero-logo .union-provisional-button-wrap {
    position: absolute;
    left: 16px;
    bottom: 16px;
    margin: 0;
    max-width: calc(100% - 32px);
    gap: 7px;
  }

  .hero-logo .union-provisional-button-wrap .union-provisional-btn {
    position: static;
    max-width: 100%;
    padding: 14px 16px;
    min-height: 52px;
    font-size: 12px;
  }

  .union-provisional-updated {
    font-size: 10px;
  }
}
    
    
    /* UNION - Pulsante blu classifiche provvisorie */
    .hero-logo .union-provisional-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 9px;
      margin-right: 20px;
      padding: 13px 20px;
      border: 1px solid #3568e0;
      border-radius: 12px;
      background: linear-gradient(135deg, #061b64, #103a9b);
      color: #ffffff;
      font-family: inherit;
      font-size: 12px;
      font-weight: 900;
      letter-spacing: 0.7px;
      white-space: nowrap;
      cursor: pointer;
      box-shadow: 0 0 18px rgba(35, 90, 220, 0.45);
    }

    /* UNION - Correzione esclusiva telefono verticale */
@media (max-width: 1100px) and (orientation: portrait) {
  .hero {
  position: relative;
  min-height: 230px;
  padding-bottom: 24px;
}

  .hero-logo .union-provisional-btn {
    position: absolute;
    left: 16px;
    bottom: 22px;
    margin: 0;
    max-width: calc(100% - 32px);
    padding: 18px 30px;
    font-size: 16px;
    min-height: 58px;
    border-radius: 14px;
    white-space: nowrap;
  }
}
    
    .hero-logo .union-provisional-btn:hover {
      background: linear-gradient(135deg, #103a9b, #2057d5);
      border-color: #78a4ff;
    }

    /* UNION - Finestra provvisorie a schermo intero */
.union-provisional-overlay {
  align-items: flex-start;
  justify-content: center;
  padding: 0;
  overflow: hidden;
}

.union-provisional-modal {
  width: 100%;
  max-width: none;
  height: 100dvh;
  max-height: 100dvh;
  overflow-y: auto;
  overflow-x: hidden;
  border-radius: 0;
  box-sizing: border-box;
}

.union-provisional-result-image {
  width: 100%;
  max-width: none;
  height: auto;
}

    .union-provisional-content {
      padding: 32px 34px 36px;
    }

    /* UNION - Giorni e date più grandi */
    .union-provisional-day {
      min-height: 100px;
      gap: 10px;
      padding: 18px 12px;
      font-size: 15px;
      font-weight: 900;
    }

    .union-provisional-day-date {
      font-size: 23px;
      font-weight: 900;
      line-height: 1.1;
      opacity: 1;
    }

    /* UNION - Chiusura finestra */
    .union-provisional-close {
      background: rgba(255, 255, 255, 0.08);
      color: #ffffff;
      font-size: 29px;
      cursor: pointer;
    }

    @media (max-width: 700px) {
      .union-provisional-content {
        padding: 18px 12px 22px;
      }

      .union-provisional-day {
        min-height: 76px;
        padding: 12px 5px;
        font-size: 11px;
        gap: 7px;
      }

      .union-provisional-day-date {
        font-size: 17px;
      }

      .hero-logo .union-provisional-btn {
        margin-right: 8px;
        padding: 10px 12px;
        font-size: 10px;
        white-space: normal;
        text-align: center;
      }
    }

        /* UNION - Lobby classifiche provvisorie */
    .union-provisional-lobbies {
      display: grid;
      grid-template-columns: repeat(var(--union-lobby-count, 7), minmax(0, 1fr));
      gap: 12px;
      margin-top: 22px;
    }

    .union-provisional-lobby {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 7px;
      min-height: 82px;
      padding: 14px 10px;
      border: 1px solid rgba(95, 145, 240, 0.40);
      border-radius: 12px;
      background: linear-gradient(
        135deg,
        rgba(14, 39, 104, 0.70),
        rgba(12, 22, 54, 0.85)
      );
      color: #ffffff;
      font-family: inherit;
      font-size: 20px;
      font-weight: 900;
      cursor: pointer;
      transition: background 0.2s, border-color 0.2s;
    }

    .union-provisional-lobby span {
      color: #a9c4ff;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.5px;
    }

    .union-provisional-lobby:hover {
      background: linear-gradient(135deg, #103a9b, #1646b2);
      border-color: #78a4ff;
    }

    @media (max-width: 700px) {
      .union-provisional-lobbies {
        gap: 9px;
      }

      .union-provisional-lobby {
        min-height: 72px;
        font-size: 17px;
      }

      .union-provisional-lobby span {
        font-size: 11px;
      }
    }
    
    /* UNION - Logo APEX responsive */
.union-provisional-apex {
  display: block;
  width: clamp(110px, 12vw, 190px);
  height: clamp(75px, 8vw, 125px);
  object-fit: contain;
  margin-left: auto;
  margin-right: 24px;
  flex-shrink: 1;
  min-width: 0;
}

/* Smartphone verticale */
@media (max-width: 700px) {
  .union-provisional-apex {
    width: clamp(55px, 16vw, 95px);
    height: 65px;
    margin-right: 8px;
  }
}

/* Smartphone orizzontale (landscape) */
@media (max-height: 500px) and (orientation: landscape) {
  .union-provisional-apex {
    width: clamp(75px, 11vw, 125px);
    height: 65px;
    margin-right: 10px;
  }
}
    
/* UNION - Visualizzatore PNG classifiche provvisorie */
#unionProvisionalLobbies[hidden],
#unionProvisionalViewer[hidden] {
  display: none !important;
}

.union-provisional-image-view {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  margin-top: 22px;
}

.union-provisional-back {
  align-self: flex-start;
  padding: 12px 20px;
  border: 1px solid #5279d4;
  border-radius: 12px;
  background: linear-gradient(135deg, #102b73, #1745a0);
  color: #ffffff;
  font-family: inherit;
  font-size: 13px;
  font-weight: 900;
  cursor: pointer;
}

.union-provisional-back:hover {
  background: linear-gradient(135deg, #1745a0, #2563d8);
}


/* UNION - Restyling oro e intestazione PNG */

#unionProvisionalClose.union-provisional-close {
  background: linear-gradient(135deg, #f5d778 0%, #c99a25 55%, #926515 100%);
  color: #17120a;
  border: 1px solid #f6df92;
  border-radius: 12px;
  box-shadow: 0 3px 18px rgba(218, 166, 36, 0.22),
              inset 0 1px 0 rgba(255,255,255,0.35);
  font-weight: 900;
  font-size: 11px;
  letter-spacing: 0.5px;
  line-height: 1.4;
  transition: transform 0.2s, box-shadow 0.2s, filter 0.2s;
}

#unionProvisionalClose.union-provisional-close:hover {
  filter: brightness(1.12);
  transform: translateY(-2px);
  box-shadow: 0 5px 24px rgba(237, 184, 48, 0.42);
}

/* Nasconde i cinque giorni soltanto quando si visualizza un PNG */
.union-provisional-modal.union-viewing-png #unionProvisionalDays {
  display: none !important;
}

.union-provisional-modal.union-viewing-png .union-provisional-content {
  padding-top: 16px;
}

.union-provisional-navigation {
  grid-template-columns: 1fr;
  position: relative;
  gap: 12px;
}

.union-provisional-navigation .union-provisional-back {
  grid-row: 1;
  grid-column: 1;
  justify-self: start;
  z-index: 1;
}

.union-provisional-current-day {
  grid-row: 2;
  grid-column: 1;
  width: 100%;
  gap: 10px;
  padding: 4px 0 10px;
}

.union-provisional-current-day span {
  color: #f3d478;
  font-size: clamp(17px, 2vw, 26px);
  font-weight: 950;
  letter-spacing: 1.4px;
  text-shadow: 0 0 18px rgba(227, 174, 35, 0.22);
}

.union-provisional-current-day strong {
  color: #ffffff;
  font-size: clamp(15px, 1.4vw, 20px);
  font-weight: 900;
  letter-spacing: 1px;
}

.union-provisional-current-day::after {
  content: "";
  display: block;
  width: min(680px, 85%);
  height: 2px;
  margin: 6px auto 0;
  background: linear-gradient(90deg,
    transparent,
    #b88622 18%,
    #ffe18b 50%,
    #b88622 82%,
    transparent
  );
  box-shadow: 0 0 10px rgba(255, 202, 65, 0.65),
              0 0 22px rgba(255, 185, 35, 0.22);
}

.union-provisional-current-day::after {
  order: 1;
  margin-top: 0;
}

.union-provisional-current-day strong {
  order: 2;
}

/* UNION - FIX centratura intestazione classifiche provvisorie */
.union-provisional-current-day {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  text-align: center;
}

.union-provisional-current-day span {
  order: 0;
  display: block;
  width: 100%;
  text-align: center;
}

.union-provisional-current-day::after {
  order: 1;
  width: min(680px, 85%);
  margin: 8px auto;
}

.union-provisional-current-day strong {
  order: 2;
  display: block;
  width: 100%;
  text-align: center;
}

.union-provisional-quick-lobbies {
  grid-row: 3;
  grid-column: 1;
  margin-top: 2px;
}

@media (max-width: 700px) {
  .union-provisional-navigation {
    gap: 12px;
  }

  .union-provisional-navigation .union-provisional-back {
    justify-self: center;
  }

  .union-provisional-current-day span {
    font-size: 16px;
    letter-spacing: 0.5px;
  }

  .union-provisional-current-day strong {
    font-size: 14px;
  }

  #unionProvisionalClose.union-provisional-close {
    font-size: 9px;
    padding: 7px 9px;
    max-width: 125px;
  }
}




/* UNION - Navigazione rapida classifiche provvisorie */
.union-provisional-navigation {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  width: 100%;
}

.union-provisional-navigation .union-provisional-back {
  align-self: flex-start;
  white-space: nowrap;
}

.union-provisional-current-day {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  min-width: 0;
  text-align: center;
}

.union-provisional-current-day span {
  order: 0;
  display: block;
  width: 100%;
  color: #f3d478;
  font-size: clamp(17px, 2vw, 26px);
  font-weight: 900;
  letter-spacing: 1.4px;
  text-align: center;
  text-shadow: 0 0 18px rgba(227, 174, 35, 0.22);
}

.union-provisional-current-day::after {
  content: "";
  order: 1;
  display: block;
  width: min(680px, 85%);
  height: 2px;
  flex-shrink: 0;
  margin: 4px auto;
  background: linear-gradient(
    90deg,
    transparent,
    #b88622 18%,
    #ffe18b 50%,
    #b88622 82%,
    transparent
  );
  box-shadow:
    0 0 10px rgba(255, 202, 65, 0.65),
    0 0 22px rgba(255, 185, 35, 0.22);
}

.union-provisional-current-day strong {
  order: 2;
  display: block;
  width: 100%;
  color: #ffffff;
  font-size: clamp(15px, 1.4vw, 20px);
  font-weight: 900;
  letter-spacing: 1px;
  text-align: center;
}

.union-provisional-quick-lobbies {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  width: 100%;
  gap: 9px;
}

.union-provisional-quick-lobby {
  min-width: 54px;
  padding: 11px 14px;
  border: 1px solid #405171;
  border-radius: 9px;
  background: #1a2947;
  color: #ffffff;
  font-family: inherit;
  font-size: 13px;
  font-weight: 900;
  cursor: pointer;
  transition: background 0.2s, border-color 0.2s;
}

.union-provisional-quick-lobby:hover {
  background: #294577;
  border-color: #82aaff;
}

.union-provisional-quick-lobby.active {
  background: #2054b6;
  border-color: #8cb0ff;
  box-shadow: 0 0 0 1px #8cb0ff;
}

@media (max-width: 700px) {
  .union-provisional-navigation {
    gap: 14px;
  }

  .union-provisional-navigation .union-provisional-back {
    align-self: center;
    padding: 10px 14px;
    font-size: 11px;
  }

  .union-provisional-current-day span {
    font-size: 16px;
    letter-spacing: 0.5px;
  }

  .union-provisional-current-day strong {
    font-size: 16px;
  }

  .union-provisional-current-day::after {
    width: 85%;
  }

  .union-provisional-quick-lobbies {
    gap: 6px;
  }

  .union-provisional-quick-lobby {
    min-width: 43px;
    padding: 9px 10px;
    font-size: 12px;
  }
}



.union-provisional-result-image {
  display: block;
  width: 100%;
  max-width: 1050px;
  height: auto;
  object-fit: contain;
  border-radius: 12px;
}    

/* UNION - PNG provvisorie a tutta larghezza */
#unionProvisionalViewer {
  width: 100%;
  max-width: none;
}

.union-provisional-image-view {
  width: 100%;
  max-width: none;
  align-items: stretch;
}

.union-provisional-result-image {
  display: block;
  width: 100%;
  max-width: none;
  height: auto;
  object-fit: contain;
}

/* UNION - Logo APEX adattivo */
.union-provisional-apex {
  width: clamp(190px, 18vw, 330px);
  height: 150px;
  max-width: 30%;
  object-fit: contain;
  margin-left: auto;
  margin-right: 28px;
}

@media (max-width: 700px) {
  .union-provisional-apex {
    width: clamp(70px, 20vw, 120px);
    height: 75px;
    max-width: 23%;
    margin-right: 8px;
  }
}

@media (max-height: 500px) and (orientation: landscape) {
  .union-provisional-apex {
    width: clamp(100px, 15vw, 180px);
    height: 80px;
    max-width: 25%;
    margin-right: 12px;
  }
}

/* UNION - Banner a tendina durante visualizzazione PNG */
.union-provisional-header {
  max-height: 250px;
  overflow: hidden;
  transition:
    max-height 0.45s ease,
    padding 0.45s ease,
    opacity 0.35s ease,
    border-width 0.45s ease;
}

.union-provisional-modal.union-viewing-png .union-provisional-header {
  max-height: 0;
  padding-top: 0;
  padding-bottom: 0;
  opacity: 0;
  border-bottom-width: 0;
}

.hero-logo img {
      height: 120px;
      width: auto;
      max-width: 100%;
      filter:
        drop-shadow(0 0 18px rgba(255,215,0,0.55))
        drop-shadow(0 0 40px rgba(255,215,0,0.25));
    }

    .tabs {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 12px;
  width: 100%;
}

.race-png-panel {
  border-radius: 18px;
  border: 1px solid rgba(255,255,255,0.10);
  background: rgba(0,0,0,0.22);
  padding: 16px;
  display: grid;
  gap: 12px;
}

.race-png-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  align-items: center;
}

.race-png-title {
  font-size: 20px;
  font-weight: 900;
  letter-spacing: 0.6px;
  text-transform: uppercase;
  line-height: 1.1;

  color: white;

  text-shadow:
    0 0 10px rgba(255,215,0,0.35),
    0 0 18px rgba(160,90,255,0.25);
}

.race-png-select {
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid rgba(255,255,255,0.14);
  background: rgba(0,0,0,0.28);
  color: white;
  font-weight: 900;
}

.race-png-tabs {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 10px;
}

.race-png-viewer {
  display: none;
  padding: 14px;
  border-radius: 18px;
  border: 1px solid rgba(255,255,255,0.10);
  background: rgba(0,0,0,0.30);
}

.race-png-viewer.visible {
  display: block;
}

.race-png-viewer img {
  width: 100%;
  height: auto;
  display: block;
  border-radius: 14px;
}

.race-waiting-panel {
  min-height: 260px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 42px 24px;
  border-radius: 16px;
  border: 1px solid rgba(255, 215, 0, 0.72);
  background:
    radial-gradient(
      600px 180px at 50% 0%,
      rgba(255, 215, 0, 0.10),
      transparent 65%
    ),
    linear-gradient(
      180deg,
      rgba(255,255,255,0.035),
      rgba(0,0,0,0.18)
    );
  box-shadow:
    0 0 10px rgba(255, 215, 0, 0.25),
    0 0 32px rgba(255, 185, 0, 0.12),
    inset 0 0 28px rgba(255, 215, 0, 0.035);
}

.race-waiting-pill {
  padding: 7px 15px;
  margin-bottom: 18px;
  border-radius: 999px;
  border: 1px solid rgba(255, 215, 0, 0.80);
  background: rgba(255, 215, 0, 0.10);
  color: #ffe36e;
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 1.4px;
  text-transform: uppercase;
  box-shadow: 0 0 16px rgba(255, 215, 0, 0.18);
}

.race-waiting-title {
  color: #ffffff;
  font-size: 22px;
  font-weight: 950;
  letter-spacing: 0.8px;
  line-height: 1.15;
}

.race-waiting-meta {
  margin-top: 12px;
  color: #ffd700;
  font-size: 14px;
  font-weight: 900;
  letter-spacing: 1.2px;
}

.race-waiting-text {
  margin-top: 20px;
  color: rgba(255,255,255,0.68);
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.2px;
}
@media (max-width: 640px) {
  .race-waiting-panel {
    min-height: 220px;
    align-items: flex-start;
    justify-content: center;
    text-align: left;
    padding: 32px 22px;
  }

  .race-waiting-pill {
    margin-bottom: 16px;
  }

  .race-waiting-title {
    font-size: 19px;
    line-height: 1.2;
  }

  .race-waiting-meta {
    font-size: 13px;
  }

  .race-waiting-text {
    font-size: 12px;
    line-height: 1.5;
  }
}

.race-dg-panel {
  display: none;
  margin-top: 14px;
}

.dg-accordion {
  border-radius: 20px;
  border: 1px solid rgba(255,215,0,0.24);
  background:
    radial-gradient(700px 220px at 8% 0%, rgba(255,215,0,0.14), transparent 55%),
    radial-gradient(520px 220px at 92% 0%, rgba(160,90,255,0.13), transparent 55%),
    linear-gradient(180deg, rgba(255,255,255,0.055), rgba(0,0,0,0.28));
  box-shadow:
    0 12px 36px rgba(0,0,0,0.28),
    inset 0 0 18px rgba(255,255,255,0.025);
  overflow: hidden;
}

.dg-logo-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px 20px 4px 20px;
}

.dg-logo-wrap img {
  display: block;
  width: auto;
  height: 54px;
  object-fit: contain;
}

.dg-accordion-summary {
  padding: 17px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.dg-accordion-title {
  font-size: 18px;
  font-weight: 900;
  letter-spacing: 0.8px;
  text-transform: uppercase;
  text-shadow:
    0 0 10px rgba(255,215,0,0.28),
    0 0 18px rgba(160,90,255,0.18);
}

.dg-accordion-subtitle {
  margin-top: 4px;
  font-size: 12px;
  font-weight: 800;
  opacity: 0.68;
  letter-spacing: 0.3px;
}

.dg-accordion-content {
  display: grid;
  gap: 8px;
  padding: 0 16px 16px 16px;
}

.dg-signature {
  padding: 0 20px 18px 20px;
  text-align: right;
  font-size: 14px;
  font-weight: 800;
  font-style: italic;
  letter-spacing: 0.4px;
  color: rgba(255,255,255,0.72);
}

.dg-driver-row {
  appearance: none;
  border: none;
  width: 100%;
  border-radius: 14px;
  padding: 12px 14px;
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 12px;
  text-align: left;
  color: white;
  background:
    linear-gradient(90deg, rgba(255,255,255,0.06), rgba(255,255,255,0.025));
  border: 1px solid rgba(255,255,255,0.10);
  box-shadow:
    inset 0 0 14px rgba(255,255,255,0.018),
    0 8px 18px rgba(0,0,0,0.18);
}

.dg-driver-name {
  font-size: 15px;
  font-weight: 900;
  letter-spacing: 0.25px;
}

.dg-mini-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 54px;
  padding: 7px 12px;
  border-radius: 999px;
  color: white;
  font-size: 14px;
  font-weight: 900;
  letter-spacing: 0.65px;
  box-shadow:
    0 0 16px rgba(0,0,0,0.28),
    inset 0 1px 0 rgba(255,255,255,0.22);
}

.dg-mini-pill.time {
  background: linear-gradient(180deg, #ff4b4b, #b91c1c);
}

.race-png-viewer.loading::before {
  content: "Caricamento...";
  display: block;
  text-align: center;
  font-weight: 900;
  letter-spacing: 1px;
  padding: 40px 0;
  opacity: 0.7;
}

.tab-btn {
  appearance: none;
  border: none;
  outline: none;
  cursor: pointer;
  width: 100%;
  min-width: 0;
  padding: 14px 12px;
  border-radius: 14px;
  border: 1px solid rgba(255,255,255,0.10);
  background: rgba(255,255,255,0.04);
  color: white;
  font-weight: 900;
  font-size: 12px;
  letter-spacing: 0.45px;
  text-transform: uppercase;
  transition: transform 0.15s ease, border-color 0.15s ease, background 0.15s ease, box-shadow 0.15s ease, opacity 0.15s ease;
  white-space: nowrap;
  text-align: center;
}

    .tab-btn:hover:not(:disabled) {
      transform: translateY(-1px);
      border-color: rgba(255,215,0,0.22);
      box-shadow: 0 0 18px rgba(255,215,0,0.08);
    }

    .tab-btn.saved {
      background: rgba(34,197,94,0.14);
      border-color: rgba(34,197,94,0.30);
      box-shadow: 0 0 18px rgba(34,197,94,0.08);
    }

    .tab-check {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-left: 6px;
  width: 18px;
  height: 18px;
  border-radius: 999px;
  background: linear-gradient(180deg, #22c55e, #15803d);
  color: white;
  font-size: 13px;
  font-weight: 900;
  box-shadow:
    0 0 8px rgba(34,197,94,0.85),
    0 0 18px rgba(34,197,94,0.45);
  vertical-align: middle;
}

.tab-missing {
  opacity: 0.55;
}

    .tab-btn.preloaded {
      opacity: 1;
    }

    .tab-btn.active {
  background: linear-gradient(
    180deg,
    rgba(255,215,0,0.38),
    rgba(255,180,0,0.16)
  );
  border-color: rgba(255,235,80,1);
box-shadow:
  0 0 10px rgba(255,230,60,0.95),
  0 0 28px rgba(255,195,0,0.65),
  inset 0 0 22px rgba(255,225,70,0.18);
  color: #ffffff;
  text-shadow: 0 0 8px rgba(255,255,255,0.35);
}
.tab-btn.active:hover {
  border-color: rgba(255,235,80,1);
  box-shadow:
    0 0 10px rgba(255,230,60,0.95),
    0 0 28px rgba(255,195,0,0.65),
    inset 0 0 22px rgba(255,225,70,0.18);
}    

.tab-btn:disabled {
      opacity: 0.45;
      cursor: not-allowed;
      box-shadow: none;
    }

    .tab-btn.active-loading {
  background: rgba(255,215,0,0.18);
  border-color: rgba(255,215,0,0.45);
  box-shadow: 0 0 18px rgba(255,215,0,0.18);
}

.tab-btn.active-loading::after {
  content: " ⏳";
  animation: blink 1s infinite;
}

.tab-btn.active-ready {
  background: linear-gradient(180deg, rgba(34,197,94,0.18), rgba(34,197,94,0.10));
  border-color: rgba(34,197,94,0.45);
}

@keyframes blink {
  0%,100% { opacity: 1; }
  50% { opacity: 0.3; }
}

    .viewer-shell {
  border-radius: 22px;
  border: 1px solid rgba(255,255,255,0.10);
  background: rgba(0,0,0,0.35);
  backdrop-filter: blur(12px);
  box-shadow: 0 14px 60px rgba(0,0,0,0.35);
  overflow: visible;
  min-height: 0;
  position: relative;
}

    .home-panel {
      min-height: 980px;
      display: grid;
      place-items: center;
      padding: 40px;
    }

    .home-card {
  width: 100%;
  max-width: 680px; /* più stretta */
  border-radius: 20px;
  border: 1px solid rgba(255,255,255,0.10);
  background:
    linear-gradient(180deg, rgba(255,255,255,0.05), rgba(255,255,255,0.02));
  box-shadow: 0 10px 30px rgba(0,0,0,0.30);

  padding: 20px; /* meno spazio */
  display: grid;
  gap: 12px;
  justify-items: center;
  text-align: center;
}

    .home-card img {
  max-width: 100%;
  height: auto;
  max-height: 140px; /* prima era ~220 */
  filter:
    drop-shadow(0 0 14px rgba(255,215,0,0.35))
    drop-shadow(0 0 22px rgba(255,215,0,0.18));
}

    .home-card-title {
  font-size: 22px;
  font-weight: 900;
  letter-spacing: 0.6px;
  text-transform: uppercase;
  line-height: 1.2;

  text-shadow:
    0 0 10px rgba(255,215,0,0.25),
    0 0 18px rgba(160,90,255,0.18);
}

     .home-card.fade-out {
  opacity: 0;
  transform: translateY(-10px);
  transition: opacity 1.6s ease, transform 0.8s ease;
}

    .home-card-text {
      font-size: 14px;
      line-height: 1.55;
      opacity: 0.82;
      max-width: 760px;
    }

    .booting-panel {
      display: grid;
      place-items: center;
      min-height: 980px;
      padding: 40px;
    }

    .booting-card {
      width: 100%;
      max-width: 760px;
      border-radius: 24px;
      border: 1px solid rgba(255,255,255,0.10);
      background:
        linear-gradient(180deg, rgba(255,255,255,0.05), rgba(255,255,255,0.02));
      box-shadow: 0 12px 40px rgba(0,0,0,0.30);
      padding: 28px;
      display: grid;
      gap: 18px;
      text-align: center;
      justify-items: center;
    }

    .booting-title {
      font-size: 22px;
      font-weight: 900;
      letter-spacing: 0.3px;
      text-transform: uppercase;
    }

    .booting-text {
      font-size: 13px;
      line-height: 1.55;
      opacity: 0.8;
      max-width: 560px;
    }

    .booting-bar {
      position: relative;
      width: 100%;
      max-width: 360px;
      height: 12px;
      border-radius: 999px;
      background: rgba(255,255,255,0.06);
      overflow: hidden;
      border: 1px solid rgba(255,255,255,0.10);
      box-shadow: inset 0 0 14px rgba(0,0,0,0.25);
    }

    .booting-bar::before {
      content: "";
      position: absolute;
      top: 0;
      bottom: 0;
      left: -35%;
      width: 35%;
      border-radius: 999px;
      background:
        linear-gradient(90deg, rgba(255,215,0,0.95), rgba(220,220,220,0.95), rgba(160,90,255,0.95));
      box-shadow:
        0 0 18px rgba(255,215,0,0.25),
        0 0 22px rgba(160,90,255,0.18);
      animation: portalLoadSlide 2.8s ease-in-out infinite;
    }

    .booting-bar::after {
      content: "";
      position: absolute;
      top: 0;
      bottom: 0;
      left: -20%;
      width: 20%;
      border-radius: 999px;
      background:
        linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.42), rgba(255,255,255,0));
      filter: blur(2px);
      animation: portalLoadShine 2.8s ease-in-out infinite;
    }

    .sponsors-strip {
  width: calc(100% - 28px);
  margin: 8px 14px 0;
  padding: 4px 26px 7px;

  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;

  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 16px;

  background:
    linear-gradient(
      90deg,
      rgba(255,215,0,0.025) 0%,
      rgba(255,255,255,0.035) 50%,
      rgba(160,90,255,0.025) 100%
    );

  box-shadow:
    inset 0 1px 0 rgba(255,255,255,0.035),
    0 8px 28px rgba(0,0,0,0.18);

  overflow: hidden;
}

/* CSI BOLOGNA */

.sponsors-csi {
  width: 100%;
  height: 78px;

  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
}

.sponsors-csi img {
  display: block;
  width: auto;
  height: 62px;
  max-width: 205px;
  object-fit: contain;

  transform: translateY(1px);

  filter:
    drop-shadow(0 0 1px rgba(255,245,170,1))
    drop-shadow(0 0 2px rgba(255,220,40,1))
    drop-shadow(0 0 4px rgba(255,185,0,0.95))
    drop-shadow(0 0 7px rgba(255,145,0,0.65));
}
/* LINEA GLOW ORO */

.sponsors-glow-line {
  width: min(560px, 38%);
  height: 2px;
  margin: 2px auto 4px;
  flex-shrink: 0;

  border-radius: 999px;

  background:
    linear-gradient(
      90deg,
      rgba(255,215,0,0) 0%,
      rgba(255,215,0,0.45) 16%,
      rgba(255,235,135,1) 50%,
      rgba(255,215,0,0.45) 84%,
      rgba(255,215,0,0) 100%
    );

  box-shadow:
    0 0 5px rgba(255,215,0,0.95),
    0 0 12px rgba(255,190,0,0.55),
    0 0 20px rgba(255,160,0,0.25);
}

/* SPONSOR */

.sponsors-row {
  width: 100%;
  height: 72px;

  display: flex;
  align-items: center;
  justify-content: space-around;
  gap: 12px;

  padding: 0 10px;
}

.sponsors-row img {
  display: block;
  width: auto;
  object-fit: contain;
  flex: 0 1 auto;
}

/* DIMENSIONI INDIVIDUALI */

.sponsor-giansante {
  height: 78px;
  max-width: 145px;
}

.sponsor-terrybet {
  height: 190px;
  max-width: 360px;
}

.sponsor-cockpit {
  height: 115px;
  max-width: 265px;
}

.sponsor-eng {
  height: 165px;
  max-width: 320px;
}

.sponsor-travel {
  height: 67px;
  max-width: 120px;
}

.sponsor-pizzolon {
  height: 105px;
  max-width: 180px;
}

.sponsor-edil {
  height: 140px;
  max-width: 330px;
}

.sponsor-pomati {
  height: 180px;
  max-width: 390px;
}

/* RIFINITURA POSIZIONE SPONSOR DESKTOP */

.sponsor-eng {
  transform: translateX(24px);
}

.sponsor-travel {
  transform: translateX(22px);
}

.sponsor-pizzolon {
  transform: translateX(28px);
}

.sponsor-edil {
  transform: translateX(-22px);
}

.sponsor-pomati {
  transform: translateX(-30px);
}
/* TABLET */

@media (max-width: 1100px) {
  .sponsors-strip {
    padding: 6px 16px 12px;
  }

  .sponsors-row {
    height: auto;
    flex-wrap: wrap;
    justify-content: center;
    gap: 12px 22px;
  }
}

/* TELEFONO */

@media (max-width: 700px) {
  .sponsors-strip {
    width: calc(100% - 20px);
    margin: 8px 10px 0;
    padding: 8px 12px 14px;
  }

  .sponsors-csi {
    height: 70px;
  }

  .sponsors-csi img {
    height: 64px;
    max-width: 205px;
  }

  .sponsors-glow-line {
    width: 68%;
    margin: 0 auto 10px;
  }

  .sponsors-row {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    height: auto;
    gap: 14px 18px;
    padding: 0;
  }

  .sponsors-row img {
    justify-self: center;
    max-width: 145px;
  }

  .sponsor-giansante {
    height: 60px;
  }

  .sponsor-terrybet {
    height: 54px;
  }

  .sponsor-cockpit {
    height: 56px;
  }

  .sponsor-eng {
    height: 58px;
  }

  .sponsor-travel {
    height: 62px;
  }

  .sponsor-pizzolon {
    height: 60px;
  }

  .sponsor-edil {
    height: 54px;
  }

  .sponsor-pomati {
    height: 58px;
  }
}
    
    .movements-wrap {
      display: none;
      width: 100%;
      justify-content: flex-end;
      padding: 14px 14px 0 14px;
      background: rgba(0,0,0,0.10);
    }

    .movements-wrap.visible {
      display: flex;
    }

    .movements-details {
      width: 100%;
      max-width: 660px;
      border-radius: 16px;
      border: 1px solid rgba(255,255,255,0.10);
      background: rgba(255,255,255,0.04);
      box-shadow: 0 10px 30px rgba(0,0,0,0.22);
      overflow: hidden;
    }

    .movements-summary {
  list-style: none;
  cursor: pointer;
  padding: 20px 22px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;

  font-size: 18px;
  font-weight: 900;
  letter-spacing: 0.7px;
  text-transform: uppercase;
  color: white;

  border-radius: 16px;

  background:
    linear-gradient(90deg,
      rgba(34,197,94,0.22),
      rgba(255,215,0,0.18),
      rgba(239,68,68,0.22)
    );

  border: 1px solid rgba(255,255,255,0.12);

  box-shadow:
    0 0 25px rgba(255,215,0,0.10),
    inset 0 0 20px rgba(255,255,255,0.05);

  transition: all 0.2s ease;
}

.movements-summary:hover {
  transform: scale(1.015);
  box-shadow:
    0 0 35px rgba(255,215,0,0.18),
    inset 0 0 25px rgba(255,255,255,0.08);
}

.movements-content {
  padding: 18px;
  display: grid;
  gap: 6px;
}

.movements-row {
  display: grid;
  grid-template-columns: 130px 1fr;
  gap: 14px;
  align-items: start;
  padding: 12px 0;
  border-bottom: 1px solid rgba(255,255,255,0.06);
}

.movements-label-promote,
.movements-label-relegate {
  display: flex;
  align-items: center;
  gap: 8px;

  font-size: 13px;
  font-weight: 900;
  letter-spacing: 0.45px;
  text-transform: uppercase;

  padding-top: 2px;
}

.movements-label-promote {
  color: #22c55e;
}

.movements-label-relegate {
  color: #ef4444;
}

.movement-arrow {
  font-size: 18px;
  font-weight: 900;
}

.movement-arrow-up {
  color: #22c55e;
}

.movement-arrow-down {
  color: #ef4444;
}

.movements-list {
  display: grid;
  gap: 8px;
}

.movement-driver-badge {
  display: flex;
  align-items: center;
  gap: 8px;

  width: fit-content;

  padding: 8px 12px;
  border-radius: 999px;

  font-size: 14px;
  font-weight: 800;

  border: 1px solid rgba(255,255,255,0.08);
}

.movement-driver-badge-promote {
  background: rgba(34, 197, 94, 0.14);
  color: #d9ffe6;
}

.movement-driver-badge-relegate {
  background: rgba(239, 68, 68, 0.14);
  color: #ffe0e0;
}

.movement-driver-dot {
  width: 8px;
  height: 8px;

  border-radius: 999px;

  background: currentColor;
}

.movements-empty {
  font-size: 14px;
  line-height: 1.45;
  color: rgba(255,255,255,0.84);
}

.movements-note {
  padding-top: 12px;
  font-size: 12px;
  line-height: 1.45;
  color: rgba(255,255,255,0.72);
}

    .iframe-wrap {
  display: none;
  width: 100%;
  min-height: 0;
  background: transparent;
  padding: 14px 14px 0 14px;
}

    .iframe-wrap.visible {
      display: block;
    }

    #leagueFrame {
  width: 100%;
  display: block;
}

    .footer {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      padding: 6px 4px 0 4px;
      font-size: 12px;
      color: rgba(255,255,255,0.58);
      letter-spacing: 0.2px;
    }

    @keyframes portalLoadSlide {
      0% { left: -35%; }
      50% { left: 100%; }
      100% { left: -35%; }
    }

    @keyframes portalLoadShine {
      0% { left: -20%; }
      50% { left: 100%; }
      100% { left: -20%; }
    }

    @media (min-width: 701px) {
  .home-panel,
  .booting-panel {
    min-height: 360px;
    place-items: start center;
    padding: 34px 40px 40px 40px;
  }

  .home-card,
  .booting-card {
    margin-top: 0;
  }
}
    
@media (min-width: 701px) {
  .movements-wrap {
    justify-content: flex-start;
    padding-left: 18px;
  }
}

@media (max-width: 1100px) {
      body {
        padding: 14px;
      }

      .shell {
        gap: 14px;
      }

      .hero {
        padding: 16px;
        gap: 14px;
      }

      .hero-top {
        align-items: flex-start;
      }

      .hero-title {
        font-size: 28px;
      }

      .hero-subtitle {
        font-size: 13px;
      }

      .viewer-shell {
        min-height: auto;
      }

      .home-panel,
      .booting-panel {
        min-height: auto;
        padding: 22px 14px;
      }

      .iframe-wrap {
        min-height: auto;
        padding: 10px;
      }
    }

    @media (max-width: 700px) {
  html,
  body {
    width: 100%;
    min-width: 0;
    overflow-x: auto;
    overflow-y: auto;
  }

  body {
    padding: 10px;
  }

  .shell {
    width: 1260px;
    min-width: 1260px;
    max-width: none;
    margin: 0;
  }

  .hero {
    padding: 14px;
    border-radius: 18px;
  }

  .hero-title {
    font-size: 22px;
    line-height: 1.08;
  }

  .hero-subtitle {
    font-size: 12px;
  }

  .hero-badge {
    font-size: 11px;
    padding: 6px 10px;
  }

  .hero-logo img {
    height: 82px;
  }

  .tabs {
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 10px;
  }

  .tab-btn {
    padding: 13px 12px;
    font-size: 11px;
  }

  .viewer-shell {
    width: 1260px;
    min-width: 1260px;
    max-width: none;
    overflow: visible;
    border-radius: 18px;
  }

  .iframe-wrap {
    width: 1260px;
    min-width: 1260px;
    max-width: none;
    padding: 8px;
    overflow: visible;
  }

  #leagueFrame {
    width: 1260px !important;
    min-width: 1260px !important;
    display: block;
  }

  .home-panel,
  .booting-panel {
    padding: 16px 10px;
  }

  .home-card,
  .booting-card {
    padding: 18px 14px;
    border-radius: 18px;
  }

  .home-card-title,
  .booting-title {
    font-size: 22px;
  }

  .home-card-text,
  .booting-text {
    font-size: 13px;
  }

  .movements-wrap {
    padding: 10px 10px 0 10px;
  }

  .movements-row {
    grid-template-columns: 1fr;
    gap: 6px;
  }

  .footer {
    font-size: 11px;
  }
  @media (max-width: 700px) {
  #splashText {
    font-size: 22px;
    letter-spacing: 2px;
  }
}
  /* 🔥 FIX OVERLAP HEADER CLASSIFICA */
  .championship-header,
  .header-top,
  .title-row {
    display: flex;
    flex-wrap: wrap !important;
    gap: 6px;
  }

  .championship-title,
  .header-title {
    white-space: normal !important;
    word-break: break-word;
  }

  .championship-subtitle,
  .header-circuit {
    width: 100%;
    font-size: 11px;
    opacity: 0.8;
  }
}

    @media print {
      html, body {
        background: #0b0d12;
      }

      body {
        padding: 0;
      }

      .shell {
        max-width: none;
        gap: 12px;
      }
    }

    #splashScreen {
  position: fixed;
  inset: 0;
  z-index: 9999;
  background: black;
  display: block;
  overflow: hidden;
}

#splashScreen img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  z-index: 1;
  opacity: 0;
  animation: splashImageIn 1s ease-out 0.65s forwards;
}

.splash-desktop {
  display: block !important;
}

.splash-mobile {
  display: none !important;
}

@media (orientation: portrait) {

  .splash-desktop {
    display: none !important;
  }

  .splash-mobile {
    display: block !important;
  }

  .mobile-scroll-arrow {
    display: block !important;
    position: fixed !important;
    right: 10px !important;
    top: 52% !important;
    transform: translateY(-50%);
    z-index: 9999 !important;

    font-size: 34px !important;
    font-weight: 900 !important;
    line-height: 1 !important;

    color: #ffd700 !important;
    text-shadow:
      0 0 8px rgba(255,215,0,0.85),
      0 0 18px rgba(255,215,0,0.50);

    pointer-events: none !important;
  }

}

#splashText {
  position: absolute;
  bottom: 12%;
  width: 100%;
  text-align: center;
  font-size: 52px;
  font-weight: 900;
  letter-spacing: 3px;
  color: white;
  font-family: 'Orbitron', sans-serif;
  z-index: 3;

  opacity: 0;
  transform: translateY(26px);

  text-shadow:
    0 0 12px rgba(255,215,0,0.95),
    0 0 28px rgba(255,215,0,0.55),
    0 0 46px rgba(0,0,0,0.9);

  animation: splashTextIn 2.4s ease-out 0.05s forwards;
}

#splashSubText {
  position: absolute;
  bottom: 4%;
  width: 100%;
  text-align: center;
  font-size: 18px;
  font-weight: 900;
  letter-spacing: 2.5px;
  opacity: 0;
  color: rgba(255,255,255,0.95);
  font-family: 'Orbitron', sans-serif;
  z-index: 3;

  text-shadow:
    0 0 8px rgba(255,255,255,0.75),
    0 0 16px rgba(255,215,0,0.55);

  animation: splashTextIn 1.4s ease-out 0.15s forwards;
}

.splash-progress {
  position: absolute;
  left: 50%;
  bottom: 18%;
  transform: translateX(-50%);
  width: min(420px, 72vw);
  height: 7px;
  overflow: hidden;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.14);
  box-shadow: 0 0 12px rgba(255, 190, 40, 0.18);
  z-index: 3;
  opacity: 0;
animation: unionSplashTrackIn 0.25s ease 1s forwards;
}

@keyframes unionSplashTrackIn {
  to {
    opacity: 1;
  }
}
.splash-progress-bar {
  width: 0;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(
    90deg,
    #8f5b00 0%,
    #ffb300 45%,
    #fff0a0 70%,
    #ffb300 100%
  );
  box-shadow:
    0 0 8px rgba(255, 183, 0, 0.9),
    0 0 18px rgba(255, 153, 0, 0.65);
  animation: unionSplashProgress 7s linear 1s forwards;
}

@keyframes unionSplashProgress {
  from {
    width: 0%;
  }

  to {
    width: 100%;
  }
}

#splashHint {
  display: block;
  font-size: 24px; /* più grande */
  margin-top: 14px;
  color: black; /* testo nero pieno */
  font-weight: 900;
  letter-spacing: 1.8px;
  text-align: center;

  /* 🔥 contorno bianco + glow oro */
  text-shadow:
    /* contorno bianco netto */
    1px 1px 0 white,
    -1px 1px 0 white,
    1px -1px 0 white,
    -1px -1px 0 white,

    /* glow bianco base */
    0 0 6px rgba(255,255,255,1),
    0 0 12px rgba(255,255,255,0.9),

    /* glow oro forte */
    0 0 18px rgba(255,215,0,0.9),
    0 0 30px rgba(255,215,0,0.7),
    0 0 46px rgba(255,215,0,0.5);

  animation: splashHintGlow 1.6s ease-in-out infinite;
}

@media (max-width: 700px) {
  #splashHint {
    font-size: 20px;
    padding: 0 12px;
  }

  .splash-progress {
    bottom: 15%;
    width: min(320px, 72vw);
    height: 6px;
  }
}

@keyframes splashHintGlow {
  0% {
    opacity: 0.7;
    text-shadow:
      0 0 4px rgba(255,255,255,0.6),
      0 0 8px rgba(255,215,0,0.4);
  }

  50% {
    opacity: 1;
    text-shadow:
      0 0 10px rgba(255,255,255,1),
      0 0 18px rgba(255,215,0,0.9);
  }

  100% {
    opacity: 0.7;
    text-shadow:
      0 0 4px rgba(255,255,255,0.6),
      0 0 8px rgba(255,215,0,0.4);
  }
}

@keyframes splashTextIn {
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes splashImageIn {
  to {
    opacity: 1;
  }
}
  </style>
</head>
<body>
<div id="splashScreen">
  <img
    class="splash-desktop"
    src="${splashDataUrl}"
    alt="UNION 2026 Splash Desktop"
  />

  <img
    class="splash-mobile"
    src="${splashMobileDataUrl || splashDataUrl}"
    alt="UNION 2026 Splash Mobile"
  />

  <div class="splash-progress">
  <div class="splash-progress-bar"></div>
</div>
</div>
  <div class="shell">
    <div class="hero">
  <div class="hero-top">
    <div class="hero-title-wrap">
      <div class="hero-badge">UNION 2026 • ROUND 2</div>
<div class="hero-title">Portale Classifiche UNION</div>
      <div class="hero-subtitle">
        Consulta le classifiche generali delle Leghe e i risultati delle singole gare del Round 2.
      </div>
    </div>

        <div class="hero-logo">

<div class="union-special-buttons">

<div class="union-special-buttons-row">

${showFinalistsInExport && currentRace === 5 ? `
<button
  type="button"
  id="unionFinalistsOpen"
  class="union-special-btn"
  
style="color:#fff8d6;background:linear-gradient(135deg,#493000 0%,#a36b00 35%,#e5b83d 55%,#805000 100%);border:2px solid #ffdb63;text-shadow:0 2px 8px #503000;box-shadow:0 0 15px rgba(255,208,55,.65),0 0 35px rgba(255,190,20,.38),inset 0 1px 0 rgba(255,255,255,.5);"
>
  PILOTI FINALISTI
</button>
` : ""}

${showFinalResultsInExport && currentRace === 5 ? `
<button
  type="button"
  id="unionFinalResultsOpen"
  class="union-special-btn"
  style="color:#fff8d6;background:linear-gradient(135deg,#493000 0%,#a36b00 35%,#e5b83d 55%,#805000 100%);border:2px solid #ffdb63;text-shadow:0 2px 8px #503000;box-shadow:0 0 15px rgba(255,208,55,.65),0 0 35px rgba(255,190,20,.38),inset 0 1px 0 rgba(255,255,255,.5);"
>
    RISULTATI FINALI ROUND 2
</button>
` : ""}

${showSuperfinalsInExport && currentRace === 5 ? `
<button
  type="button"
  id="unionSuperfinalsOpen"
  class="union-special-btn"
  style="color:#f3e8ff;background:linear-gradient(135deg,#3b0764 0%,#7e22ce 35%,#a855f7 55%,#581c87 100%);border:2px solid #c084fc;text-shadow:0 2px 8px #3b0764;box-shadow:0 0 15px rgba(192,132,252,.65),0 0 35px rgba(168,85,247,.38),inset 0 1px 0 rgba(255,255,255,.5);"
>
  SUPERFINALS
</button>
` : ""}

  </div>

${showStatisticsInExport && currentRace === 5 ? `
<button
  type="button"
  id="unionStatisticsOpen"
  class="union-special-btn"
  style="color:#e0f7ff;background:linear-gradient(135deg,#082f49 0%,#0369a1 35%,#38bdf8 55%,#075985 100%);border:2px solid #7dd3fc;text-shadow:0 2px 8px #082f49;box-shadow:0 0 15px rgba(56,189,248,.65),0 0 35px rgba(56,189,248,.38),inset 0 1px 0 rgba(255,255,255,.5);"
>
  STATISTICHE
</button>
` : ""}

</div>

  ${showProvisionalInExport ? `

<div class="union-provisional-button-wrap">
  <button
    class="union-provisional-btn"
    type="button"
    id="unionProvisionalOpen"
    title="Apri le classifiche provvisorie"
    aria-haspopup="dialog"
  >
    <span class="union-provisional-dot"></span>
    <span>CLASSIFICHE PROVVISORIE · GARA ${currentRace}</span>
  </button>
  
<div class="union-provisional-updated">
  <svg
    width="13"
    height="13"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="9"></circle>
    <path d="M12 7v5l3 2"></path>
  </svg>
  Aggiornato il ${unionProvisionalUpdateDate} · ore ${unionProvisionalUpdateTime}
</div>

</div>

  ` : ""}

    ${logoDataUrl ? `<img src="${logoDataUrl}" alt="UNION 2026 Logo" />` : ""}
</div>
  </div>
</div>

<!-- UNION - Finestra classifiche provvisorie -->
<div
  id="unionProvisionalModal"
  class="union-provisional-overlay"
  role="presentation"
  hidden
>
  <section
    class="union-provisional-modal"
    role="dialog"
    aria-modal="true"
    aria-labelledby="unionProvisionalTitle"
    tabindex="-1"
  >
        <div class="union-provisional-header">
      <div class="union-provisional-brand">
        <img
          src="/union-logo.png"
          alt="Logo UNION"
          class="union-provisional-logo"
        />

        <div class="union-provisional-heading">
          <div class="union-provisional-kicker">
            UNION 2026 • ROUND 2
          </div>

          <h2 id="unionProvisionalTitle">
            CLASSIFICHE PROVVISORIE
          </h2>

          <div class="union-provisional-circuit">
  GARA ${currentRace} • ${(UNION_PROVISIONAL_CIRCUITS[currentRace] || "").toUpperCase()}
</div>
        </div>
      </div>
<img
  src="/logoapex.png"
  alt="Logo APEX"
  class="union-provisional-apex"
/>

<button
  type="button"
  id="unionProvisionalClose"
  class="union-provisional-close"
  aria-label="Torna alle classifiche definitive"
  title="Torna alle classifiche definitive"
  style="width: 168px; height: auto; min-height: 48px; padding: 9px 12px; font-size: 11px; font-weight: 800; line-height: 1.35; text-align: center; letter-spacing: 0.4px; white-space: normal; flex-shrink: 0;"
>
  TORNA ALLE<br/>CLASSIFICHE DEFINITIVE
</button>
      
    </div>

    <div class="union-provisional-content">
      <div id="unionProvisionalDays" class="union-provisional-days">
  <button
    type="button"
    class="union-provisional-day active"
    data-day="lunedi"
    aria-pressed="true"
  >
    LUNEDÌ
  </button>

  <button
    type="button"
    class="union-provisional-day"
    data-day="martedi"
        ${unionPublishedProvisionalDays.includes("martedi") ? "" : "disabled"}
    title="Classifiche non ancora pubblicate"
  >
    MARTEDÌ
  </button>

  <button
    type="button"
    class="union-provisional-day"
    data-day="mercoledi"
    ${unionPublishedProvisionalDays.includes("mercoledi") ? "" : "disabled"}
    title="Classifiche non ancora pubblicate"
  >
    MERCOLEDÌ
  </button>

  <button
    type="button"
    class="union-provisional-day"
    data-day="giovedi"
    ${unionPublishedProvisionalDays.includes("giovedi") ? "" : "disabled"}
    title="Classifiche non ancora pubblicate"
  >
    GIOVEDÌ
  </button>

  <button
    type="button"
    class="union-provisional-day"
    data-day="venerdi"
    ${unionPublishedProvisionalDays.includes("venerdi") ? "" : "disabled"}
    title="Classifiche non ancora pubblicate"
  >
    VENERDÌ
  </button>
</div>
      <div id="unionProvisionalLobbies" class="union-provisional-lobbies">
  <button type="button" class="union-provisional-lobby" data-lobby="A1">A1 <span>STAR</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A2">A2 <span>ELITE</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A3">A3 <span>PRO GOLD</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A4">A4 <span>PRO SILVER</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A5">A5 <span>STAR</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A6">A6 <span>PRO AMA</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A7">A7 <span>AMA</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A8">A8 <span>ELITE</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A9">A9 <span>PRO SILVER</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A10">A10 <span>STAR</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A11">A11 <span>AMA</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A12">A12 <span>ELITE</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A13">A13 <span>PRO SILVER</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A14">A14 <span>PRO GOLD</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A15">A15 <span>PRO AMA</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A16">A16 <span>PRO AMA</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A17">A17 <span>STAR</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A18">A18 <span>ELITE</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A19">A19 <span>AMA</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A20">A20 <span>PRO AMA</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A21">A21 <span>PRO GOLD</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A22">A22 <span>PRO SILVER</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A23">A23 <span>AMA</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A24">A24 <span>PRO GOLD</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A25">A25 <span>PRO SILVER</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A26">A26 <span>PRO AMA</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A27">A27 <span>AMA</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A28">A28 <span>PRO GOLD</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A29">A29 <span>STAR</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A30">A30 <span>ELITE</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A31">A31 <span>PRO GOLD</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A32">A32 <span>PRO AMA</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A33">A33 <span>AMA</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A34">A34 <span>STAR</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A35">A35 <span>ELITE</span></button>
  <button type="button" class="union-provisional-lobby" data-lobby="A36">A36 <span>PRO SILVER</span></button>
</div>
      <div id="unionProvisionalViewer"></div>
    </div>
  </section>
</div>

<div class="race-png-panel">
  <div>
    <div class="race-png-title">Classifiche Assolute UNION 2026 • Round 2</div>
    <div class="absolute-rank-hint" style="font-size:12px; opacity:0.72; margin-top:4px;">
  Seleziona una lega per aprire la relativa classifica assoluta.
</div>
  </div>

    <div class="tabs" id="tabs">
    ${tabsHtml}
  </div>
</div>

${showFinalistsInExport && currentRace === 5 ? `

  <div class="race-png-panel" id="unionFinalistsPanel" style="display:none;">
  
<div style="display:flex;align-items:center;justify-content:space-between;gap:24px;flex-wrap:wrap;padding:24px 28px;margin-bottom:24px;border:1px solid rgba(255,215,0,.32);border-radius:20px;background:linear-gradient(105deg,rgba(104,78,13,.35),rgba(15,20,37,.96) 55%,rgba(53,28,77,.45));box-shadow:0 0 30px rgba(255,215,0,.10);">

  <div class="union-provisional-brand">
    
<img
  src="/union-logo.png"
  alt="Logo UNION"
  class="union-provisional-logo"
  
style="width:120px;height:135px;max-width:none;flex-shrink:0;filter:drop-shadow(0 0 9px rgba(255,215,0,.48)) drop-shadow(0 0 20px rgba(255,190,40,.22));"

/>


    <div class="union-provisional-heading">
      <div class="union-provisional-kicker">
        UNION 2026 • ROUND 2
      </div>

      
<h2 style="margin:8px 0 12px;font-size:clamp(34px,3.5vw,48px);font-weight:1000;font-style:italic;letter-spacing:2px;line-height:1.2;background:linear-gradient(180deg,#ffffff 0%,#fff5ac 24%,#ffd700 48%,#e49a00 75%,#fff0a0 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 0 7px rgba(255,215,0,.85)) drop-shadow(0 0 22px rgba(255,175,0,.55));">
  PILOTI FINALISTI
</h2>


      <div style="font-size:14px;font-weight:800;color:#e9c966;letter-spacing:.6px;">
        GARA 5 • ${finalistsSource === "provisional"
          ? "CLASSIFICA PROVVISORIA"
          : "CLASSIFICA DEFINITIVA"}
      </div>
    </div>
  </div>

  
<img
  src="/logoapex.png"
  alt="Logo APEX"
  class="union-provisional-apex"
  style="filter:drop-shadow(0 0 9px rgba(255,215,0,.38)) drop-shadow(0 0 20px rgba(255,190,40,.18));"
/>

</div>


  <div class="race-png-tabs" id="unionFinalistsTabs"></div>
  <div id="unionFinalistsViewer"></div>
</div>
` : ""}

${showSuperfinalsInExport && currentRace === 5 ? `

<div class="race-png-panel" id="unionSuperfinalsPanel" style="display:none;">

<div style="display:flex;align-items:center;justify-content:space-between;gap:24px;flex-wrap:wrap;padding:24px 28px;margin-bottom:24px;border:1px solid rgba(192,132,252,.32);border-radius:20px;background:linear-gradient(105deg,rgba(88,28,135,.35),rgba(15,20,37,.96) 55%,rgba(53,28,77,.45));box-shadow:0 0 30px rgba(192,132,252,.10);">

  <div class="union-provisional-brand">

    <img
      src="/union-logo.png"
      alt="Logo UNION"
      class="union-provisional-logo"
      style="width:120px;height:135px;max-width:none;flex-shrink:0;filter:drop-shadow(0 0 9px rgba(192,132,252,.48)) drop-shadow(0 0 20px rgba(168,85,247,.22));"
    />

    <div class="union-provisional-heading">

      <div class="union-provisional-kicker">
        UNION 2026 • ROUND 2
      </div>

      <h2 style="margin:8px 0 12px;font-size:clamp(34px,3.5vw,48px);font-weight:1000;font-style:italic;letter-spacing:2px;line-height:1.2;background:linear-gradient(180deg,#ffffff 0%,#f3e8ff 24%,#c084fc 48%,#9333ea 75%,#e9d5ff 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 0 7px rgba(192,132,252,.85)) drop-shadow(0 0 22px rgba(168,85,247,.55));">
        SUPERFINALS
      </h2>

      <div style="font-size:14px;font-weight:800;color:#d8b4fe;letter-spacing:.6px;">
        ELENCO PILOTI PROVVISORIO
      </div>

    </div>
  </div>

  <img
    src="/logoapex.png"
    alt="Logo APEX"
    class="union-provisional-apex"
    style="filter:drop-shadow(0 0 9px rgba(192,132,252,.38)) drop-shadow(0 0 20px rgba(168,85,247,.18));"
  />

</div>

<div class="race-png-tabs" id="unionSuperfinalsTabs"></div>
<div id="unionSuperfinalsViewer"></div>

</div>
` : ""}

${showStatisticsInExport && currentRace === 5 && unionDefinitiveStatistics ? `
<div class="race-png-panel" id="unionStatisticsPanel" style="display:none;">

  <button
    type="button"
    id="unionStatisticsBack"
    class="union-provisional-close"
    style="display:block;width:max-content;max-width:100%;margin:0 0 28px auto;padding:13px 28px;background:#092b1c;color:#fff;border:1px solid #16834d;border-radius:12px;font-size:15px;font-weight:900;white-space:nowrap;cursor:pointer;"
  >
    TORNA AL PORTALE
  </button>

  <div id="unionStatisticsHeader" style="display:flex;align-items:center;justify-content:space-between;gap:24px;flex-wrap:nowrap;padding:24px 28px;margin-bottom:24px;border:1px solid rgba(56,189,248,.32);border-radius:20px;background:linear-gradient(105deg,rgba(8,78,115,.35),rgba(15,20,37,.96) 55%,rgba(28,53,77,.45));box-shadow:0 0 30px rgba(56,189,248,.10);">

    <div class="union-provisional-brand">
      <img
        src="/union-logo.png"
        alt="Logo UNION"
        class="union-provisional-logo"
        style="width:120px;height:135px;max-width:none;flex-shrink:0;filter:drop-shadow(0 0 9px rgba(56,189,248,.48)) drop-shadow(0 0 20px rgba(56,189,248,.22));"
      />

      <div class="union-provisional-heading">
        <div class="union-provisional-kicker">
          UNION 2026 • ROUND 2
        </div>

        <h2 style="margin:8px 0 12px;font-size:clamp(34px,3.5vw,48px);font-weight:1000;font-style:italic;letter-spacing:2px;line-height:1.2;background:linear-gradient(180deg,#ffffff 0%,#e0f7ff 24%,#7dd3fc 48%,#0284c7 75%,#bae6fd 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 0 7px rgba(56,189,248,.85)) drop-shadow(0 0 22px rgba(56,189,248,.55));">
          STATISTICHE ROUND 2
        </h2>
      </div>
    </div>

    <img
      src="/logoapex.png"
      alt="Logo APEX"
      class="union-provisional-apex"
      style="filter:drop-shadow(0 0 9px rgba(56,189,248,.38)) drop-shadow(0 0 20px rgba(56,189,248,.18));"
    />
  </div>

  <div class="race-png-tabs" id="unionStatisticsTabs"></div>

  <div id="unionStatisticsViewer" style="max-width:1400px;margin:0 auto;">

<style>
    #unionStatisticsViewer .stats-section {
    margin: 0 0 28px;
    padding: 0;
    background: transparent;
    border: none;
  }

  #unionStatisticsViewer .stats-title {
    margin: 22px 0 14px;
    color: #7dd3fc;
    font-size: 24px;
    font-weight: 1000;
    font-style: italic;
    text-align: center;
    letter-spacing: 1px;
    text-shadow: 0 0 15px rgba(56,189,248,.35);
  }

  #unionStatisticsViewer .stats-summary {
    width: max-content;
    max-width: 100%;
    box-sizing: border-box;
    margin: 0 auto 22px;
    padding: 8px 18px;
    border: 1px solid rgba(56,189,248,.4);
    border-radius: 999px;
    background: rgba(56,189,248,.07);
    color: #bae6fd;
    text-align: center;
    font-size: 13px;
    font-weight: 900;
    letter-spacing: .7px;
  }

  #unionStatisticsViewer .stats-table-wrap {
    overflow-x: auto;
  }

  #unionStatisticsViewer table {
    width: 100%;
    border-collapse: collapse;
    color: white;
    font-size: 15px;
    font-variant-numeric: tabular-nums;
  }

  #unionStatisticsViewer th {
    padding: 14px 7px;
    color: #ffe4a0;
    background: transparent;
    border-bottom: 2px solid #d4af37;
    white-space: nowrap;
    text-align: center;
    font-size: 13px;
    font-weight: 900;
    letter-spacing: .7px;
  }

  #unionStatisticsViewer td {
    padding: 13px 7px;
    color: #ffffff;
    border-bottom: 1px solid rgba(255,215,0,.20);
    text-align: center;
    vertical-align: middle;
    font-weight: 800;
  }

  #unionStatisticsViewer tbody tr:nth-child(odd) {
    background: rgba(255,255,255,.035);
  }

  #unionStatisticsViewer tbody tr:nth-child(even) {
    background: rgba(255,255,255,.012);
  }

  #unionStatisticsViewer .stats-team {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 48px;
    max-width: 100%;
    padding: 6px 10px;
    border-radius: 8px;
    box-sizing: border-box;
    background: linear-gradient(135deg,#101d35,#172947);
    border: 1px solid rgba(255,215,0,.45);
    box-shadow: 0 0 10px rgba(255,215,0,.10);
    color: #ffe7a0;
    font-size: 12px;
    font-weight: 900;
    letter-spacing: .5px;
    white-space: nowrap;
  }

  #unionStatisticsViewer td:last-child {
    color: #7dd3fc;
    font-weight: 1000;
    text-shadow: 0 0 8px rgba(56,189,248,.25);
  }

  #unionStatisticsViewer .stats-note {
    margin-top: 20px;
    padding: 14px;
    border: 1px solid rgba(255,215,0,.20);
    border-radius: 10px;
    background: rgba(255,215,0,.025);
    color: #cbd5e1;
    font-size: 12px;
    line-height: 1.6;
  }

  @media (max-width:600px) {
    #unionStatisticsViewer table {
      font-size: 12px;
    }

    #unionStatisticsViewer th,
    #unionStatisticsViewer td {
      padding: 9px 4px;
    }

    #unionStatisticsViewer .stats-title {
      font-size: 18px;
    }

    #unionStatisticsViewer .stats-team {
      min-width: 36px;
      padding: 5px 6px;
      font-size: 10px;
    }
  }
</style>

${(() => {
  const stats = unionDefinitiveStatistics
  if (!stats) return ""

  const safe = (value: unknown) =>
    String(value ?? "—")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")

  const pct = (value: number) =>
    value.toFixed(2) + "%"

    const section = (
    title: string,
    summary: string,
    headers: string[],
    rows: (string | number)[][],
    note: string
  ) => `
    <section class="stats-section">
      <h3 class="stats-title">${safe(title.replace(/^[^A-ZÀ-Ü]+/, ""))}</h3>
      <div class="stats-summary">${safe(summary)}</div>
      <div class="stats-table-wrap">
        <table>
          <thead>
            <tr>
              ${headers.map(h => {
  if (h === "POLE POSITION" || h === "GIRI VELOCI") {
    const isPole = h === "POLE POSITION"
    const rgb = isPole ? "255,215,0" : "160,90,255"

    return '<th><span style="' +
      'display:inline-flex;' +
      'align-items:center;' +
      'justify-content:center;' +
      'padding:6px 12px;' +
      'border-radius:14px;' +
      'background:rgba(' + rgb + ',0.92);' +
      'border:1px solid rgba(' + rgb + ',0.55);' +
      'box-shadow:0 0 22px rgba(' + rgb + ',' +
      (isPole ? '0.20' : '0.18') + ');' +
      'color:rgba(0,0,0,0.92);' +
      'font-size:12px;' +
      'font-weight:900;' +
      'letter-spacing:0.6px;' +
      'white-space:nowrap;' +
      '">' + safe(h) + '</span></th>'
  }

  return ["🥇", "🥈", "🥉"].includes(h)
    ? '<th style="font-size:26px;line-height:1">' + safe(h) + '</th>'
    : "<th>" + safe(h) + "</th>"
}).join("")}
            </tr>
          </thead>
          <tbody>
            ${rows.map(row =>
              "<tr>" +
              row.map((cell, index) => {
  const header = headers[index]

  if (header === "RITIRI" && Number(cell) > 0) {
  return '<td style="' +
    'color:#FF4141;' +
    'font-weight:900;' +
    'text-shadow:0 0 8px rgba(255,65,65,0.40);' +
    '">' + safe(cell) + '</td>'
}

  if (header === "% RITIRI") {
  const initialPilots = Number(row[headers.indexOf("PILOTI G1")]) || 0
  const activePilots = Number(row[headers.indexOf("PILOTI G5")]) || 0

  const icons = Array.from({ length: initialPilots }, (_, i) => {
    const color = i < activePilots ? "#38BDF8" : "#FF4141"

    return `
      <svg
        viewBox="0 0 12 22"
        style="width:11px;height:auto;min-width:0;flex-shrink:1;filter:drop-shadow(0 0 3px ${color}66);"
        fill="${color}"
      >
        <circle cx="6" cy="3.5" r="3"/>
        <path d="M3 8 Q6 6 9 8 L12 14 L9 15 L8 12 L8 21 L4 21 L4 12 L3 15 L0 14 Z"/>
      </svg>
    `
  }).join("")

  return `
    <td>
      <div style="margin-bottom:9px;">
        ${safe(cell)}
      </div>
      <div style="
        display:flex;
        flex-wrap:nowrap;
justify-content:center;
align-items:center;
gap:1px;
width:100%;
margin:0 auto;
      ">
        ${icons}
      </div>
    </td>
  `
}

  if (header === "% PENALITÀ") {
  const parsePercentage = (value: string | number) =>
    Number(String(value).replace("%", "").replace(",", ".")) || 0

  const percentage = parsePercentage(cell)

  const maxPercentage = Math.max(
    0,
    ...rows.map(r => parsePercentage(r[index]))
  )

  const ratio = maxPercentage > 0
    ? Math.max(0, Math.min(1, percentage / maxPercentage))
    : 0

  const getHue = (p: number) => {
    if (p <= 3) return 120
    if (p <= 7) return 120 - ((p - 3) / 4) * 60
    if (p <= 10) return 60 - ((p - 7) / 3) * 30
    if (p <= 13) return 30 - ((p - 10) / 3) * 30
    return 0
  }

  const hue = getHue(percentage)
  const color = `hsl(${hue},95%,55%)`
  const circumference = 2 * Math.PI * 39

  return `
    <td>
      <svg
        viewBox="0 0 100 100"
        style="display:block;width:82px;height:82px;margin:0 auto;overflow:visible;"
      >
        <circle
          cx="50" cy="50" r="39"
          fill="${color}"
          opacity="0.04"
        />

        <circle
          cx="50" cy="50" r="39"
          fill="none"
          stroke="rgba(255,255,255,0.09)"
          stroke-width="5"
        />

        ${ratio > 0 ? `
          <circle
            cx="50" cy="50" r="39"
            fill="none"
            stroke="${color}"
            stroke-width="5"
            stroke-linecap="round"
            stroke-dasharray="${circumference * ratio} ${circumference}"
            transform="rotate(-90 50 50)"
            style="filter:drop-shadow(0 0 5px ${color});"
          />
        ` : ""}

        <text
          x="50"
          y="50"
          text-anchor="middle"
          dominant-baseline="central"
          fill="${color}"
          font-size="17"
          font-weight="900"
        >${safe(cell)}</text>
      </svg>
    </td>
  `
}

if (header === "% ASSENZE") {
  const parsePercentage = (value: string | number) =>
    Number(String(value).replace("%", "").replace(",", ".")) || 0

  const percentage = parsePercentage(cell)

  const maxPercentage = Math.max(
    0,
    ...rows.map(r => parsePercentage(r[index]))
  )

  const barWidth = maxPercentage > 0
    ? Math.max(0, Math.min(100, (percentage / maxPercentage) * 100))
    : 0

  const getHue = (p: number) => {
    if (p <= 3) return 120
    if (p <= 7) return 120 - ((p - 3) / 4) * 60
    if (p <= 10) return 60 - ((p - 7) / 3) * 30
    if (p <= 13) return 30 - ((p - 10) / 3) * 30
    return 0
  }

  const hueStart = getHue(Math.max(0, percentage - 2))
  const hueEnd = getHue(percentage)

  return '<td>' +
    '<div style="width:100%;max-width:180px;margin:0 auto;">' +
      '<div style="margin-bottom:7px;">' +
        safe(cell) +
      '</div>' +
      '<div style="' +
        'height:9px;' +
        'background:rgba(255,255,255,0.07);' +
        'border:1px solid rgba(255,255,255,0.12);' +
        'border-radius:5px;' +
        'overflow:hidden;' +
      '">' +
        '<div style="' +
          'height:100%;' +
          'width:' + barWidth + '%;' +
          'background:linear-gradient(90deg,' +
            'hsl(' + hueStart + ',85%,38%),' +
            'hsl(' + hueEnd + ',95%,55%));' +
          'border-radius:5px;' +
          'box-shadow:0 0 10px hsla(' +
            hueEnd + ',90%,50%,0.45);' +
        '"></div>' +
      '</div>' +
    '</div>' +
  '</td>'
}

  const medalColors: Record<string, string> = {
  "🥇": "#FFD700",
  "🥈": "#B8D0E0",
  "🥉": "#CD7F32",
  "POLE POSITION": "#FFD700",
  "GIRI VELOCI": "#B67CFF"
}

  const medalColor = medalColors[header]

  if (
    medalColor &&
    Number(cell) > 0 &&
    Number(cell) === Math.max(
      ...rows.map(r => Number(r[index]))
    )
  ) {
    return '<td><span style="' +
  'display:inline-flex;' +
  'align-items:center;' +
  'justify-content:center;' +
  'min-width:32px;' +
  'padding:3px 8px;' +
  'border-radius:8px;' +
  'color:' + medalColor + ';' +
  'border:1px solid ' + medalColor + '55;' +
  'background:' + medalColor + '0D;' +
  'box-shadow:0 0 8px ' + medalColor + '15;' +
  'font-size:110%;' +
  'font-weight:900;' +
  'text-shadow:0 0 8px ' + medalColor + ';' +
  '">' + safe(cell) + '</span></td>'
  }

  return header === "TEAM"
    ? '<td><span class="stats-team">' + safe(cell) + '</span></td>'
    : "<td>" + safe(cell) + "</td>"
}).join("") +
              "</tr>"
            ).join("")}
          </tbody>
        </table>
      </div>
      <div class="stats-note">${safe(note)}</div>
    </section>
  `

  return [
    section(
      "🏆 MEDAGLIERE UNION R2 2026",
      stats.podiums.lobbiesChecked + " Lobby · " +
      stats.podiums.total + " Podi · " +
      stats.initialDrivers.teams + " Team",
      ["POS.", "TEAM", "🥇", "🥈", "🥉", "PODI TOTALI", "% PODI"],
      stats.podiums.ranking.map((item, i) => [
        i + 1,
        item.team,
        item.first,
        item.second,
        item.third,
        item.podiums,
        pct(item.percentage)
      ]),
      "% PODI: incidenza percentuale dei podi conquistati da ciascun Team sul totale del Round 2."
    ),

    section(
      "⭐ POLE POSITION PER TEAM",
      stats.poles.total + " Pole Position",
      ["POS.", "TEAM", "POLE POSITION", "% POLE"],
      stats.poles.ranking.map((item, i) => [
        i + 1,
        item.team,
        item.poles,
        pct(item.percentage)
      ]),
      "% POLE: incidenza percentuale delle Pole Position conquistate da ciascun Team sul totale del Round 2."
    ),

    section(
      "⚡ GIRI VELOCI PER TEAM",
      stats.fastestLaps.total + " Giri Veloci",
      ["POS.", "TEAM", "GIRI VELOCI", "% GV"],
      stats.fastestLaps.ranking.map((item, i) => [
        i + 1,
        item.team,
        item.fastestLaps,
        pct(item.percentage)
      ]),
      "% GV: incidenza percentuale dei Giri Veloci conquistati da ciascun Team sul totale del Round 2."
    ),

        `
    <section class="stats-section">
      <h3 class="stats-title">UTILIZZO VETTURE</h3>

      <div class="stats-summary">
        UNION 2026 • ROUND 2
      </div>

      <div style="
        width:100%;
        max-width:1100px;
        margin:35px auto;
        padding:0 12px;
        box-sizing:border-box;
      ">
        ${stats.carUsage.ranking.map(item => `
          <div style="margin-bottom:30px;">

            <div style="
              display:flex;
              align-items:center;
              justify-content:space-between;
              gap:12px;
              margin-bottom:12px;
              font-size:clamp(14px,2vw,20px);
              font-weight:900;
              color:#ffffff;
            ">
              <span>${safe(item.car)}</span>

              <span style="
                color:#7dd3fc;
                font-weight:1000;
                white-space:nowrap;
                text-shadow:0 0 10px rgba(56,189,248,.35);
              ">
                ${pct(item.percentage)}
              </span>
            </div>

            <div style="
              height:20px;
              width:100%;
              border-radius:6px;
              background:rgba(255,255,255,.07);
              border:1px solid rgba(56,189,248,.18);
              overflow:hidden;
              box-sizing:border-box;
            ">
              <div style="
                height:100%;
                width:${Math.max(0, Math.min(100, item.percentage))}%;
                border-radius:5px;
                background:linear-gradient(90deg,#0369a1,#38bdf8);
                box-shadow:0 0 12px rgba(56,189,248,.45);
              "></div>
            </div>

          </div>
        `).join("")}
      </div>

      <div class="stats-note">
        % UTILIZZO: incidenza percentuale di ciascuna
        vettura sul totale delle vetture utilizzate
        da Gara 1 a Gara 5del Round 2.
      </div>
    </section>
    `,

    `
<section class="stats-section">
  <h3 class="stats-title">RECORD ASSOLUTI</h3>

  <div class="stats-summary">
    Migliori tempi delle Gare 1–5
  </div>

  ${stats.absoluteRecords.map((item, index) => `
    <div style="margin:28px 0;">

      <div style="
        text-align:center;
        color:#ffe4a0;
        font-size:20px;
        font-weight:900;
        font-style:italic;
        letter-spacing:1px;
        margin-bottom:16px;
        text-shadow:0 0 12px rgba(255,215,0,0.30);
      ">
        GARA ${item.raceNumber} — ${safe(item.circuit.toUpperCase())}
      </div>

      <div class="stats-table-wrap">
        <table style="table-layout:fixed;">
          <thead>
            <tr>
              <th style="width:8%;">TIPO</th>
              <th style="width:23%;">PILOTA</th>
              <th style="width:10%;">TEAM</th>
              <th style="width:10%;">LEGA</th>
              <th style="width:9%;">LOBBY</th>
              <th style="width:26%;">VETTURA</th>
              <th style="width:14%;">TEMPO</th>
            </tr>
          </thead>

          <tbody>
            ${[
              { type: "PP", record: item.bestQuali },
              { type: "GV", record: item.bestFastestLap }
            ].map(entry => {
              const rgb = entry.type === "PP"
                ? "255,215,0"
                : "160,90,255"

              return `
                <tr>
                  <td>
                    <span style="
                      display:inline-flex;
                      align-items:center;
                      justify-content:center;
                      min-width:32px;
                      padding:6px 12px;
                      border-radius:14px;
                      background:rgba(${rgb},0.92);
                      border:1px solid rgba(${rgb},0.55);
                      box-shadow:0 0 22px rgba(${rgb},${entry.type === "PP" ? "0.20" : "0.18"});
                      color:rgba(0,0,0,0.92);
                      font-size:12px;
                      font-weight:900;
                      letter-spacing:0.6px;
                    ">
                      ${entry.type}
                    </span>
                  </td>

                  <td>${safe(entry.record?.pilot ?? "—")}</td>

                  <td>
                    <span class="stats-team">
                      ${safe(entry.record?.team ?? "—")}
                    </span>
                  </td>

                  <td>${safe(entry.record?.league ?? "—")}</td>
                  <td>${safe(entry.record?.lobby ?? "—")}</td>
                  <td>${safe(entry.record?.car ?? "—")}</td>
                  <td>${safe(entry.record?.time ?? "—")}</td>
                </tr>
              `
            }).join("")}
          </tbody>
        </table>
      </div>

      ${index < stats.absoluteRecords.length - 1 ? `
        <div style="
          height:2px;
          margin:28px 0;
          background:linear-gradient(
            90deg,
            transparent,
            #FFD700 15%,
            #FFD700 85%,
            transparent
          );
          box-shadow:0 0 12px rgba(255,215,0,0.65);
        "></div>
      ` : ""}

    </div>
  `).join("")}

  <div class="stats-note">
    Migliore Pole Position e miglior Giro Veloce per ciascun circuito.
  </div>
</section>
`,

    section(
      "📋 ASSENZE PER TEAM",
      stats.absences.total + " Assenze · " +
      stats.absences.totalJustified + " ASS-G · " +
      stats.absences.totalUnjustified + " ASS-I",
      ["POS.", "TEAM", "PILOTI", "ASS-G", "ASS-I", "ASSENZE", "% ASSENZE"],
      stats.absences.ranking.map((item, i) => [
        i + 1,
        item.team,
        item.initialPilots,
        item.justified,
        item.unjustified,
        item.absences,
        pct(item.percentage)
      ]),
      "ASS-G: assenze giustificate. ASS-I: assenze ingiustificate. % ASSENZE: rapporto percentuale tra le assenze totali e il numero di piloti inizialmente iscritti al Round2 Union 2026."
    ),

    section(
      "⚖️ PENALITÀ PER TEAM",
      stats.penalties.total + " Penalità",
      ["POS.", "TEAM", "PILOTI", "PENALITÀ", "% PENALITÀ"],
      stats.penalties.ranking.map((item, i) => [
        i + 1,
        item.team,
        item.initialPilots,
        item.penalties,
        pct(item.percentage)
      ]),
      "% PENALITÀ: incidenza percentuale delle penalità registrate da ciascun Team sul totale del Round 2."
    ),

    section(
      "📉 RITIRI PER TEAM",
      stats.withdrawals.totalInitialPilots + " Iscritti iniziali · " +
      stats.withdrawals.totalActivePilots + " Piloti attivi G5 · " +
      stats.withdrawals.total + " Ritiri",
      ["POS.", "TEAM", "PILOTI G1", "PILOTI G5", "RITIRI", "% RITIRI"],
      stats.withdrawals.ranking.map((item, i) => [
        i + 1,
        item.team,
        item.initialPilots,
        item.activePilots,
        item.withdrawals,
        pct(item.percentage)
      ]),
      "RITIRI: differenza tra il numero di piloti inizialmente iscritti e quelli ancora attivi a Gara 5. % RITIRI: incidenza percentuale dei ritiri di ciascun Team sul numero dei propri piloti inizialmente iscritti al Round 2."
    )
  ].join("")
})()}

<div style="text-align:center;color:#94a3b8;font-size:12px;padding:12px;">
  STATISTICHE DEFINITIVE UNION 2026 — ROUND 2<br>
  Gare 1–5 · Finali escluse
</div>

</div>

</div>
` : ""}

${showFinalResultsInExport && currentRace === 5 ? `
<div class="race-png-panel" id="unionFinalResultsPanel" style="display:none;">

  <div style="display:flex;align-items:center;justify-content:space-between;gap:24px;flex-wrap:nowrap;padding:24px 28px;margin-bottom:24px;border:1px solid rgba(255,215,0,.32);border-radius:20px;background:linear-gradient(105deg,rgba(104,78,13,.35),rgba(15,20,37,.96) 55%,rgba(53,28,77,.45));box-shadow:0 0 30px rgba(255,215,0,.10);">

    <div class="union-provisional-brand">
      <img
        src="/union-logo.png"
        alt="Logo UNION"
        class="union-provisional-logo"
        style="width:120px;height:135px;max-width:none;flex-shrink:0;filter:drop-shadow(0 0 9px rgba(255,215,0,.48)) drop-shadow(0 0 20px rgba(255,190,40,.22));"
      />

      <div class="union-provisional-heading">
        <div class="union-provisional-kicker">
          UNION 2026 • ROUND 2
        </div>

        <h2 style="margin:8px 0 12px;font-size:clamp(34px,3.5vw,48px);font-weight:1000;font-style:italic;letter-spacing:2px;line-height:1.2;background:linear-gradient(180deg,#ffffff 0%,#fff5ac 24%,#ffd700 48%,#e49a00 75%,#fff0a0 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 0 7px rgba(255,215,0,.85)) drop-shadow(0 0 22px rgba(255,175,0,.55));">
          RISULTATI FINALI ROUND 2
        </h2>
      </div>
    </div>

    <img
      src="/logoapex.png"
      alt="Logo APEX"
      class="union-provisional-apex"
      style="filter:drop-shadow(0 0 9px rgba(255,215,0,.38)) drop-shadow(0 0 20px rgba(255,190,40,.18));"
    />
  </div>

  <div class="race-png-tabs" id="unionFinalResultsTabs"></div>
  <div id="unionFinalResultsViewer"></div>

</div>
` : ""}

<div class="race-png-panel">
  <div class="race-png-head">
  <div class="race-png-title">CLASSIFICHE GARA • ROUND 2</div>

  <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap; margin-top:6px;">

    <div style="font-size:13px; opacity:0.82; font-weight:700;">
  Seleziona Gara (1–5)
</div>

<select class="race-png-select" id="racePngSelect">
  ${[1, 2, 3, 4, 5]
    .filter((race) =>
      !showProvisionalInExport ||
      officialRaceForExport === null ||
      race <= officialRaceForExport
    )
    .map(
      (race) =>
        `<option value="${race}">Gara ${race}</option>`
    )
    .join("")}
</select>
    </div>
  </div>

  <div class="race-png-tabs" id="racePngTabs"></div>
<div class="race-png-tabs race-lobby-tabs" id="raceLobbyTabs"></div>

  <div class="race-png-viewer" id="racePngViewer">
  <img id="racePngImage" src="" alt="Classifica gara" />
</div>

<div class="race-dg-panel" id="raceDgPanel"></div>
</div>

    <div class="viewer-shell">
      <div class="booting-panel" id="bootingPanel">
        <div class="booting-card">
          <div class="booting-title">Preparazione portale</div>

<div
  style="
    font-size: 18px;
    font-weight: 900;
    letter-spacing: 0.35px;
    text-transform: uppercase;
    line-height: 1.15;
    opacity: 0.92;
  "
>
  Il caricamento può richiedere fino a 30 secondi
</div>

<div class="booting-bar"></div>

<div class="booting-text">
  Le leghe saranno visibili subito dopo il caricamento.
  Il portale sta inizializzando le classifiche UNION 2026.
</div>
        </div>
      </div>

      <div class="movements-wrap" id="movementsWrap"></div>

      <div class="iframe-wrap" id="iframeWrap">
  <div id="leagueFrame"></div>
</div>
      
      <div class="sponsors-strip" id="sponsorsStrip">

  <div class="sponsors-csi">
    <img src="/csi.png" alt="CSI Bologna" />
    <div class="sponsors-glow-line"></div>
  </div>

  <div class="sponsors-row">
    <img class="sponsor-giansante" src="/giansante.png" alt="Giansante Elettricità" />
    <img class="sponsor-terrybet" src="/terrybet.png" alt="Terrybet News" />
    <img class="sponsor-cockpit" src="/cockpit.png" alt="Cockpit Tech Solution" />
    <img class="sponsor-eng" src="/eng.png" alt="Engineering Sim Racing" />
    <img class="sponsor-travel" src="/travel.png" alt="B Just Travel" />
    <img class="sponsor-pizzolon" src="/pizzolon.png" alt="Pizzolon" />
    <img class="sponsor-edil" src="/edil.png" alt="Edil Valle Piana" />
    <img class="sponsor-pomati" src="/pomati.png" alt="Pomati Chocolate Technology" />
  </div>

</div>
<div class="home-panel" id="homePanel" style="display:none;">
  <div class="home-card">
    ${logoDataUrl ? `<img src="${logoDataUrl}" alt="UNION 2026 Logo" />` : ""}
    <div class="home-card-title">ADESSO PUOI SELEZIONARE UNA LEGA</div>
  </div>
</div>

    </div>
  </div>

  <script>
    const pages = ${pagesJson};
    const unionFinalists = ${unionFinalistsJson};

const unionFinalistCars = ${unionFinalistCarsJson};

    const movementSummaryByLeague = ${movementSummaryJson};
    const isMovementRoundForHtml = ${isMovementRoundForHtml ? "true" : "false"};
    const orderedLeagues = ["STAR", "ELITE", "PRO GOLD", "PRO SILVER", "PRO AMA", "AMA"];

const lobbiesByLeague = {
  STAR: ["A1", "A5", "A10", "A17", "A29", "A34"],
  ELITE: ["A2", "A8", "A12", "A18", "A30", "A35"],
  "PRO GOLD": ["A3", "A14", "A21", "A24", "A28", "A31"],
  "PRO SILVER": ["A4", "A9", "A13", "A22", "A25", "A36"],
  "PRO AMA": ["A6", "A15", "A16", "A20", "A26", "A32"],
  AMA: ["A7", "A11", "A19", "A23", "A27", "A33"]
};
const closedLobbiesForDefinitive = ${JSON.stringify(championshipState.closedLobbies || {})};

    const tabs = document.getElementById("tabs");
    const frame = document.getElementById("leagueFrame");
    const homePanel = document.getElementById("homePanel");
    const iframeWrap = document.getElementById("iframeWrap");
    const movementsWrap = document.getElementById("movementsWrap");
    const bootingPanel = document.getElementById("bootingPanel");
    const racePngSelect = document.getElementById("racePngSelect");
const racePngTabs = document.getElementById("racePngTabs");
const raceLobbyTabs = document.getElementById("raceLobbyTabs");
const racePngViewer = document.getElementById("racePngViewer");
const racePngImage = document.getElementById("racePngImage");
const raceDgPanel = document.getElementById("raceDgPanel");


let selectedRacePng = "${latestSavedRace}";

// UNION SUPERFINALS - Elenchi piloti in ordine alfabetico
const unionSuperfinals = ${JSON.stringify(
  Object.fromEntries(
    UNION_RANKS.map((league) => [
      league,
      sortUnionSuperfinalsDrivers(
        UNION_SUPERFINALS_INITIAL[league]
      ).map(({ team, pilota }) => ({
        team,
        pilota,
      })),
    ])
  )
)};

// UNION SUPERFINALS - Visualizzazione piloti per lega

function renderUnionSuperfinals() {
  const tabsContainer = document.getElementById("unionSuperfinalsTabs");
  const viewer = document.getElementById("unionSuperfinalsViewer");

  if (!tabsContainer || !viewer) return;

  tabsContainer.innerHTML = "";
  viewer.innerHTML = "";

  function showSuperfinalsLeague(league) {
    tabsContainer.querySelectorAll("button").forEach(function(btn) {
            const active = btn.dataset.league === league;

      btn.classList.toggle("active", active);

      btn.style.background = active
        ? "linear-gradient(135deg,#7e22ce,#a855f7,#6b21a8)"
        : "linear-gradient(135deg,#2e1065,#581c87)";

      btn.style.borderColor = active ? "#e9d5ff" : "#a855f7";

      btn.style.boxShadow = active
        ? "0 0 18px rgba(192,132,252,.65)"
        : "0 0 12px rgba(168,85,247,.22)";
    });

    viewer.innerHTML = "";

    const drivers = unionSuperfinals[league] || [];

    const heading = document.createElement("div");
    heading.style.cssText =
      "display:flex;justify-content:space-between;align-items:center;" +
      "gap:12px;flex-wrap:wrap;margin:22px 0 14px;";

        const title = document.createElement("div");

    title.style.cssText =
      "display:flex;flex-direction:column;gap:7px;" +
      "border-left:4px solid #a855f7;padding-left:14px;";

    const racingTitle = document.createElement("div");
    racingTitle.textContent = league + "  •  SUPERFINALS";

    racingTitle.style.cssText =
      "font-size:clamp(22px,2.5vw,36px);" +
      "font-weight:1000;font-style:italic;" +
      "letter-spacing:1.5px;line-height:1.2;" +
      "background:linear-gradient(180deg,#ffffff 0%,#e9d5ff 35%,#a855f7 75%,#d8b4fe 100%);" +
      "-webkit-background-clip:text;background-clip:text;" +
      "-webkit-text-fill-color:transparent;" +
      "filter:drop-shadow(0 0 9px rgba(168,85,247,.55));";

    const subtitle = document.createElement("div");
    subtitle.textContent = "Piloti in ordine alfabetico";

    subtitle.style.cssText =
      "font-size:13px;font-weight:700;" +
      "letter-spacing:1px;color:#c4b5d8;";

    title.appendChild(racingTitle);
    title.appendChild(subtitle);

    const count = document.createElement("div");
    count.textContent = drivers.length + " / 14 PILOTI";
    count.style.cssText =
      "font-size:12px;font-weight:900;letter-spacing:1px;" +
      "color:#d8b4fe;border:1px solid rgba(192,132,252,.4);" +
      "border-radius:999px;padding:8px 14px;" +
      "background:rgba(192,132,252,.07);";

    heading.appendChild(title);
    heading.appendChild(count);
    viewer.appendChild(heading);

    const table = document.createElement("table");
    table.style.cssText =
      "width:100%;table-layout:fixed;border-collapse:collapse;" +
      "color:white;font-size:13px;";

    const thead = document.createElement("thead");
    const header = document.createElement("tr");

    const labels = ["N.", "TEAM", "PILOTA"];
    const widths = ["10%", "25%", "65%"];

    labels.forEach(function(label, index) {
      const th = document.createElement("th");
      th.textContent = label;
      th.style.cssText =
        "width:" + widths[index] + ";" +
        "padding:14px 7px;border-bottom:2px solid #a855f7;" +
        "text-align:left;font-size:12px;" +
        "letter-spacing:.7px;color:#e9d5ff;";

      header.appendChild(th);
    });

    thead.appendChild(header);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");

    drivers.forEach(function(driver, index) {
      const row = document.createElement("tr");

      row.style.cssText =
        "border-bottom:1px solid rgba(192,132,252,.20);" +
        "background:" + (index % 2 === 0
          ? "rgba(255,255,255,.025);"
          : "transparent;");

      const numberCell = document.createElement("td");
      numberCell.style.cssText = "padding:12px 7px;";

      const numberBadge = document.createElement("span");
      numberBadge.textContent = String(index + 1);
      numberBadge.style.cssText =
        "display:inline-flex;align-items:center;justify-content:center;" +
        "min-width:43px;height:33px;padding:0 5px;" +
        "box-sizing:border-box;border-radius:9px;" +
        "font-weight:900;font-size:16px;" +
        "font-family:ui-monospace,Consolas,monospace;" +
        "background:rgba(255,255,255,.045);" +
        "color:#f4f6ff;border:1px solid rgba(255,255,255,.22);";

      numberCell.appendChild(numberBadge);

      const teamCell = document.createElement("td");
      teamCell.style.cssText = "padding:12px 7px;";

      const teamBadge = document.createElement("span");
      teamBadge.textContent = driver.team;
      teamBadge.style.cssText =
        "display:inline-flex;align-items:center;justify-content:center;" +
        "padding:7px 12px;border-radius:9px;" +
        "font-size:13px;font-weight:900;" +
        "color:#e9d5ff;background:rgba(168,85,247,.12);" +
        "border:1px solid rgba(192,132,252,.35);";

      teamCell.appendChild(teamBadge);

      const pilotCell = document.createElement("td");
      pilotCell.textContent = driver.pilota;
      pilotCell.style.cssText =
        "padding:12px 7px;font-size:16px;font-weight:800;" +
        "color:#ffffff;overflow-wrap:anywhere;";

      row.appendChild(numberCell);
      row.appendChild(teamCell);
      row.appendChild(pilotCell);

      tbody.appendChild(row);
    });

    table.appendChild(tbody);
    viewer.appendChild(table);

    if (!drivers.length) {
      const empty = document.createElement("div");
      empty.textContent = "ELENCO PILOTI IN ATTESA DI DEFINIZIONE";
      empty.style.cssText =
        "padding:40px 12px;text-align:center;" +
        "font-weight:800;letter-spacing:1px;color:#d8b4fe;";

      viewer.appendChild(empty);
    }
  }

  Object.keys(unionSuperfinals).forEach(function(league) {
        const button = document.createElement("button");
    button.type = "button";
    button.className = "tab-btn saved preloaded";
    button.dataset.league = league;
    button.textContent = league;

    button.style.cssText =
      "color:#f3e8ff;" +
      "background:linear-gradient(135deg,#2e1065,#581c87);" +
      "border:1px solid #a855f7;" +
      "box-shadow:0 0 12px rgba(168,85,247,.22);";

    button.addEventListener("click", function() {
      showSuperfinalsLeague(league);
    });

    tabsContainer.appendChild(button);
  });

  showSuperfinalsLeague("STAR");
}

// UNION FINALI - Visualizzazione dei 14 finalisti per lega

function renderUnionFinalists() {
  const tabsContainer = document.getElementById("unionFinalistsTabs");
  const viewer = document.getElementById("unionFinalistsViewer");

  if (!tabsContainer || !viewer) return;

  tabsContainer.innerHTML = "";
  viewer.innerHTML = "";

  const normalizePilot = function(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
  };

  const carMap = {};
  Object.keys(unionFinalistCars || {}).forEach(function(key) {
    carMap[normalizePilot(key)] = unionFinalistCars[key];
  });

  function positionBadge(position, large) {
    const badge = document.createElement("span");
    badge.textContent = String(position) + "°";

    const gold = position === 1;
    const silver = position === 2;
    const bronze = position === 3;

    const background = gold
      ? "linear-gradient(180deg,#ffe680,#d8a400)"
      : silver
        ? "linear-gradient(180deg,#f4f6fa,#9da5b4)"
        : bronze
          ? "linear-gradient(180deg,#e9b17b,#a96832)"
          : "rgba(255,255,255,.045)";

    badge.style.cssText =
      "display:inline-flex;align-items:center;justify-content:center;" +
      "min-width:" + (large ? "43px;" : "30px;") +
      "height:" + (large ? "33px;" : "25px;") +
      "padding:0 5px;box-sizing:border-box;border-radius:9px;" +
      "font-weight:900;font-size:" + (large ? "16px;" : "12px;") +
      "font-family:ui-monospace,Consolas,monospace;" +
      "white-space:nowrap;" +
      "background:" + background + ";" +
      "color:" + (position <= 3 ? "#171717;" : "#f4f6ff;") +
      "border:1px solid " +
      (position <= 3 ? "rgba(255,220,130,.65);" : "rgba(255,255,255,.22);") +
      "box-shadow:" +
      (gold ? "0 0 15px rgba(255,215,0,.35);" : "none;");

    return badge;
  }

  function raceBadge(result) {
    const wrap = document.createElement("span");
    wrap.style.cssText =
      "display:inline-flex;position:relative;align-items:center;" +
      "justify-content:center;min-width:34px;";

    if (!result) {
      wrap.textContent = "—";
      wrap.style.color = "#7c8597";
      return wrap;
    }

    if (result.status) {
      const status = document.createElement("span");
      const label = result.status === "ASS-I" ||
        result.status === "ASS-G" ||
        result.status === "DNP" ? "A" :
        result.status === "DNF" ||
        result.status === "DNF-I" ||
        result.status === "DNFV" ? "NC" : result.status;

      status.textContent = label;
      status.style.cssText =
        "font-size:10px;font-weight:900;padding:5px 7px;" +
        "border-radius:8px;white-space:nowrap;" +
        "background:rgba(120,125,145,.18);" +
        "border:1px solid rgba(255,255,255,.16);" +
        "color:#e5e7eb;";

      wrap.appendChild(status);
      return wrap;
    }

    if (result.position != null && result.position > 0) {
      wrap.appendChild(positionBadge(result.position, false));

      if (result.pp || result.gv) {
        const stars = document.createElement("span");
        stars.style.cssText =
          "position:absolute;top:-8px;right:-5px;" +
          "font-size:10px;white-space:nowrap;";

        if (result.pp) {
          const pp = document.createElement("span");
          pp.textContent = "★";
          pp.style.color = "#ffd700";
          stars.appendChild(pp);
        }

        if (result.gv) {
          const gv = document.createElement("span");
          gv.textContent = "★";
          gv.style.color = "#b67cff";
          stars.appendChild(gv);
        }

        wrap.appendChild(stars);
      }
    } else {
      wrap.textContent = "—";
    }

    return wrap;
  }

  function showFinalistsLeague(league) {
    tabsContainer.querySelectorAll("button").forEach(function(btn) {
      btn.classList.toggle("active", btn.dataset.league === league);
    });

    viewer.innerHTML = "";

    const drivers = unionFinalists[league] || [];

    const heading = document.createElement("div");
    heading.style.cssText =
      "display:flex;justify-content:space-between;align-items:center;" +
      "gap:12px;flex-wrap:wrap;margin:22px 0 14px;";

    const title = document.createElement("div");
    title.textContent = league + "  •  FINALISTI";
    title.style.cssText =
      "font-size:20px;font-weight:1000;letter-spacing:1px;" +
      "color:#ffe8a0;text-shadow:0 0 15px rgba(255,215,0,.28);";

    const count = document.createElement("div");
    count.textContent = drivers.length + " PILOTI QUALIFICATI";
    count.style.cssText =
      "font-size:12px;font-weight:900;letter-spacing:1px;" +
      "color:#f5d77b;border:1px solid rgba(255,215,0,.4);" +
      "border-radius:999px;padding:8px 14px;" +
      "background:rgba(255,215,0,.07);";

    heading.appendChild(title);
    heading.appendChild(count);
    viewer.appendChild(heading);

    const table = document.createElement("table");
    table.style.cssText =
      "width:100%;table-layout:fixed;border-collapse:collapse;" +
      "color:white;font-size:13px;";

    const thead = document.createElement("thead");
    const header = document.createElement("tr");

    
const labels = ["POS", "TEAM", "PILOTA", "AUTO", "", "PUNTI"];
const widths = ["7%", "12%", "19%", "20%", "33%", "9%"];


    labels.forEach(function(label, index) {
      const th = document.createElement("th");
      th.textContent = label;
      th.style.cssText =
        "width:" + widths[index] + ";" +
        "padding:14px 7px;border-bottom:2px solid #d4af37;" +
        "text-align:" + (index === 5 ? "right;" : "left;") +
        "font-size:12px;letter-spacing:.7px;color:#ffe4a0;";

      header.appendChild(th);

if (index === 4) {
  const flags = [
    "/flags/at.png",
    "/flags/us.png",
    "/flags/jp.png",
    "/flags/jp.png",
    "/flags/de.png"
  ];

  const circuits = [
    "Red Bull Ring",
    "Watkins Glen",
    "Suzuka Circuit",
    "Autopolis",
    "Nürburgring GP"
  ];

  const flagsRow = document.createElement("div");
  
flagsRow.style.cssText =
  "display:grid;grid-template-columns:repeat(5,minmax(0,1fr));" +
  "align-items:center;gap:0;width:100%;";


  flags.forEach(function(src, raceIndex) {
    const slot = document.createElement("div");
    slot.style.cssText =
  "min-width:0;display:flex;justify-content:center;align-items:center;";

    const img = document.createElement("img");
    img.src = src;
    img.alt = circuits[raceIndex];
    img.title = "Gara " + (raceIndex + 1) + " • " + circuits[raceIndex];
    img.style.cssText =
  "width:38px;height:24px;object-fit:cover;" +
      "border-radius:2px;border:1px solid rgba(255,255,255,.25);";

    slot.appendChild(img);
    flagsRow.appendChild(slot);
  });

  th.appendChild(flagsRow);
}

    });

    thead.appendChild(header);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");

    drivers.forEach(function(driver, index) {
      const tr = document.createElement("tr");

      tr.style.cssText =
        "background:" +
        (index % 2 === 0
          ? "rgba(255,255,255,.035);"
          : "rgba(255,255,255,.012);");

      const makeCell = function() {
        const td = document.createElement("td");
        td.style.cssText =
          "padding:13px 7px;border-bottom:1px solid " +
          "rgba(255,255,255,.10);vertical-align:middle;" +
          "overflow-wrap:anywhere;";
        return td;
      };

      const posCell = makeCell();
      posCell.appendChild(positionBadge(index + 1, true));

      
const teamCell = makeCell();

const teamPill = document.createElement("span");
teamPill.textContent = driver.team || "—";

teamPill.style.cssText =
  "display:inline-flex;align-items:center;justify-content:center;" +
  "min-width:48px;max-width:100%;padding:6px 10px;" +
  "border-radius:8px;box-sizing:border-box;" +
  "background:linear-gradient(135deg,#101d35,#172947);" +
  "border:1px solid rgba(255,215,0,.45);" +
  "box-shadow:0 0 10px rgba(255,215,0,.10);" +
  "color:#ffe7a0;font-size:12px;font-weight:900;" +
  "letter-spacing:.5px;white-space:nowrap;";

teamCell.style.position = "relative";
teamCell.appendChild(teamPill);

if (Number(driver.originalPosition) > 14) {
  const replacementPill = document.createElement("span");
    const portraitMobile = window.matchMedia(
    "(pointer: coarse) and (orientation: portrait)"
  );

  const updateReplacementPill = function() {
    replacementPill.textContent =
      portraitMobile.matches ? "R" : "REPLACEMENT";
  };

    updateReplacementPill();

  const updateReplacementPosition = function() {
    replacementPill.style.right =
      portraitMobile.matches ? "-4px" : "7px";
  };

    portraitMobile.addEventListener("change", updateReplacementPill);
  portraitMobile.addEventListener("change", updateReplacementPosition);
  replacementPill.title =
    "Posizione originale: " + driver.originalPosition + "°";

  replacementPill.style.cssText =
    "position:absolute;right:7px;top:50%;" +
    "transform:translateY(-50%);" +
    "display:inline-flex;align-items:center;justify-content:center;" +
    "padding:4px 6px;border-radius:6px;" +
    "background:rgba(56,189,248,.10);" +
    "border:1px solid rgba(56,189,248,.65);" +
    "box-shadow:0 0 10px rgba(56,189,248,.20);" +
    "color:#38bdf8;font-size:9px;font-weight:900;" +
    "letter-spacing:.3px;white-space:nowrap;";

    updateReplacementPosition();
  teamCell.appendChild(replacementPill);
}

      const pilotCell = makeCell();
      pilotCell.textContent = driver.pilota;
      pilotCell.style.fontWeight = "900";
      pilotCell.style.fontSize = "14px";

      const carCell = makeCell();
      carCell.textContent =
        carMap[normalizePilot(driver.pilota)] || "—";
      carCell.style.color = "#dce3ee";
      carCell.style.fontSize = "12px";

      const racesCell = makeCell();
      const racesWrap = document.createElement("div");
      
racesWrap.style.cssText =
  "display:grid;grid-template-columns:repeat(5,minmax(0,1fr));" +
  "align-items:center;gap:0;width:100%;";


      [1, 2, 3, 4, 5].forEach(function(race) {
        const result = driver.raceResults &&
          driver.raceResults[race];

        const slot = document.createElement("div");
        

slot.style.cssText =
  "display:flex;flex-direction:column;align-items:center;" +
  "justify-content:center;gap:5px;min-width:0;" +
  "min-height:58px;box-sizing:border-box;" +
  (race > 1
    ? "border-left:1px solid rgba(255,215,0,.38);"
    : "");



        
const circuitFlags = {
  1: { src: "/flags/at.png", name: "Red Bull Ring" },
  2: { src: "/flags/us.png", name: "Watkins Glen" },
  3: { src: "/flags/jp.png", name: "Suzuka Circuit" },
  4: { src: "/flags/jp.png", name: "Autopolis" },
  5: { src: "/flags/de.png", name: "Nürburgring GP" }
};

const raceLabel = document.createElement("img");
raceLabel.src = circuitFlags[race].src;
raceLabel.alt = circuitFlags[race].name;
raceLabel.title = "Gara " + race + " • " + circuitFlags[race].name;
raceLabel.style.cssText =
  "width:23px;height:15px;object-fit:cover;" +
  "border-radius:2px;border:1px solid rgba(255,255,255,.25);" +
  "box-shadow:0 2px 7px rgba(0,0,0,.4);";


        slot.appendChild(raceBadge(result));
        racesWrap.appendChild(slot);
      });

      racesCell.appendChild(racesWrap);

      const pointsCell = makeCell();
      pointsCell.textContent = String(driver.totalPoints);
      pointsCell.style.cssText +=
        "text-align:right;font-size:19px;font-weight:1000;" +
        "color:#ffd700;text-shadow:0 0 12px rgba(255,215,0,.28);";

      tr.appendChild(posCell);
tr.appendChild(teamCell);
tr.appendChild(pilotCell);
      tr.appendChild(carCell);
      tr.appendChild(racesCell);
      tr.appendChild(pointsCell);

      tbody.appendChild(tr);
    });

    table.appendChild(tbody);

    if (drivers.length === 0) {
      const empty = document.createElement("p");
      empty.textContent =
        "Nessun finalista disponibile per questa lega.";
      viewer.appendChild(empty);
    } else {
      viewer.appendChild(table);
    }
  }

  orderedLeagues.forEach(function(league) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tab-btn saved preloaded";
    btn.dataset.league = league;
    btn.textContent = league;

    btn.addEventListener("click", function() {
      showFinalistsLeague(league);
    });

    tabsContainer.appendChild(btn);
  });

  showFinalistsLeague(orderedLeagues[0]);
}


renderUnionFinalists();

renderUnionSuperfinals();

const unionOpenSuperfinals = document.getElementById("unionSuperfinalsOpen");
const unionSuperfinalsPanel = document.getElementById("unionSuperfinalsPanel");

if (unionOpenSuperfinals && unionSuperfinalsPanel) {
  const backButton = document.createElement("button");
  backButton.type = "button";
  backButton.textContent = "TORNA AL PORTALE";
  backButton.className = "union-provisional-close";

  backButton.style.cssText =
    "display:block;width:max-content;max-width:100%;" +
    "margin:0 0 28px auto;padding:13px 28px;" +
    "background:#092b1c;color:#fff;border:1px solid #16834d;" +
    "border-radius:12px;font-size:15px;font-weight:900;" +
    "white-space:nowrap;cursor:pointer;";

  unionSuperfinalsPanel.insertBefore(
    backButton,
    unionSuperfinalsPanel.firstChild
  );

  function closeSuperfinals() {
    unionSuperfinalsPanel.style.display = "none";
    document.body.style.overflow = "";
  }

  unionOpenSuperfinals.addEventListener("click", function() {

    unionSuperfinalsPanel.style.cssText =
      "display:block;position:fixed;inset:0;z-index:99999;" +
      "width:100%;height:100vh;height:100dvh;max-width:100vw;" +
      "overflow-x:hidden;overflow-y:auto;box-sizing:border-box;" +
      "margin:0;padding:32px 38px;background:#080b12;";

    document.body.style.overflow = "hidden";
  });

  backButton.addEventListener("click", closeSuperfinals);
}


const unionOpenFinalists = document.getElementById("unionFinalistsOpen");
const unionFinalistsPanel = document.getElementById("unionFinalistsPanel");

if (unionOpenFinalists && unionFinalistsPanel) {
  const backButton = document.createElement("button");
  backButton.type = "button";
  backButton.textContent = "TORNA AL PORTALE";
  backButton.className = "union-provisional-close";
  
backButton.style.cssText =
  "display:block;width:max-content;max-width:100%;" +
  "margin:0 0 28px auto;padding:13px 28px;" +
  "background:#092b1c;color:#fff;border:1px solid #16834d;" +
  "border-radius:12px;font-size:15px;font-weight:900;" +
  "white-space:nowrap;cursor:pointer;";


  unionFinalistsPanel.insertBefore(
    backButton,
    unionFinalistsPanel.firstChild
  );

  function closeFinalists() {
    unionFinalistsPanel.style.display = "none";
    document.body.style.overflow = "";
  }

  unionOpenFinalists.addEventListener("click", function() {
    
unionFinalistsPanel.style.cssText =
  "display:block;position:fixed;inset:0;z-index:99999;" +
  "width:100%;height:100vh;height:100dvh;max-width:100vw;" +
  "overflow-x:hidden;overflow-y:auto;box-sizing:border-box;" +
  "margin:0;padding:32px 38px;background:#080b12;";

    document.body.style.overflow = "hidden";
  });

  backButton.addEventListener("click", closeFinalists);
}


const unionFinalResultsOpen = document.getElementById("unionFinalResultsOpen");
const unionFinalResultsPanel = document.getElementById("unionFinalResultsPanel");
const unionFinalResultsTabs = document.getElementById("unionFinalResultsTabs");
const unionFinalResultsViewer = document.getElementById("unionFinalResultsViewer");

if (
  unionFinalResultsOpen &&
  unionFinalResultsPanel &&
  unionFinalResultsTabs &&
  unionFinalResultsViewer
) {
  const backButton = document.createElement("button");
  backButton.type = "button";
  backButton.textContent = "TORNA AL PORTALE";
  backButton.className = "union-provisional-close";
  backButton.style.cssText =
    "display:block;width:max-content;max-width:100%;" +
    "margin:0 0 28px auto;padding:13px 28px;" +
    "background:#092b1c;color:#fff;border:1px solid #16834d;" +
    "border-radius:12px;font-size:15px;font-weight:900;" +
    "white-space:nowrap;cursor:pointer;";

  unionFinalResultsPanel.insertBefore(
    backButton,
    unionFinalResultsPanel.firstChild
  );

  const finalResultsLeagues = [
    { label: "STAR", file: "STAR" },
    { label: "ELITE", file: "ELITE" },
    { label: "PRO GOLD", file: "PRO-GOLD" },
    { label: "PRO SILVER", file: "PRO-SILVER" },
    { label: "PRO AMA", file: "PRO-AMA" },
    { label: "AMA", file: "AMA" }
  ];

  
function showFinalResultsLeague(league) {
  const header = unionFinalResultsPanel.querySelector(
    ".union-provisional-brand"
  )?.parentElement;

  // Nasconde intestazione, loghi, titolo e pulsanti delle leghe
  if (header) header.style.display = "none";
  unionFinalResultsTabs.style.display = "none";
  backButton.style.display = "none";

  unionFinalResultsViewer.innerHTML = "";

  // Pulsante per tornare ai risultati finali
  const returnButton = document.createElement("button");
  returnButton.type = "button";
  returnButton.textContent = "TORNA AI RISULTATI FINALI";
  returnButton.style.cssText =
    "display:block;width:max-content;max-width:100%;" +
    "margin:0 0 24px auto;padding:13px 28px;" +
    "background:#092b1c;color:#fff;border:1px solid #16834d;" +
    "border-radius:12px;font-size:15px;font-weight:900;" +
    "cursor:pointer;";

    returnButton.addEventListener("click", function() {
    unionFinalResultsViewer.innerHTML = "";
    if (header) header.style.display = "flex";
    unionFinalResultsTabs.style.display = "";
    backButton.style.display = "block";
  });

  unionFinalResultsViewer.appendChild(returnButton);

  // PNG della lega selezionata
  const img = document.createElement("img");
  img.alt = "Finale " + league.label;
  img.src = "/Gare/Finali/" + league.file + ".png";
  img.style.cssText =
    "display:block;width:100%;max-width:1400px;height:auto;" +
    "margin:0 auto 24px;border-radius:12px;";

  img.onerror = function() {
    img.remove();

    const message = document.createElement("div");
    message.textContent =
      "PNG non ancora disponibile per " + league.label;
    message.style.cssText =
      "text-align:center;padding:50px 20px;font-size:20px;color:#fff;";

    unionFinalResultsViewer.appendChild(message);
  };

  unionFinalResultsViewer.appendChild(img);
}


  finalResultsLeagues.forEach(function(league) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tab-btn saved preloaded";
    btn.textContent = league.label;

    btn.addEventListener("click", function() {
      showFinalResultsLeague(league);
    });

    unionFinalResultsTabs.appendChild(btn);
  });

  unionFinalResultsOpen.addEventListener("click", function() {
    unionFinalResultsPanel.style.cssText =
      "display:block;position:fixed;inset:0;z-index:99999;" +
      "width:100%;height:100vh;max-width:100vw;" +
      "overflow-x:hidden;overflow-y:auto;box-sizing:border-box;" +
      "margin:0;padding:32px 38px;background:#080b12;";

    document.body.style.overflow = "hidden";
    unionFinalResultsViewer.innerHTML = "";
    unionFinalResultsTabs.style.display = "";
    backButton.style.display = "block";
  });

  backButton.addEventListener("click", function() {
    unionFinalResultsPanel.style.display = "none";
    document.body.style.overflow = "";
  });
}


const unionStatisticsOpen = document.getElementById("unionStatisticsOpen");
const unionStatisticsPanel = document.getElementById("unionStatisticsPanel");
const unionStatisticsBack = document.getElementById("unionStatisticsBack");
const unionStatisticsHeader = document.getElementById("unionStatisticsHeader");
const unionStatisticsTabs = document.getElementById("unionStatisticsTabs");
const unionStatisticsViewer = document.getElementById("unionStatisticsViewer");

if (
  unionStatisticsOpen &&
  unionStatisticsPanel &&
  unionStatisticsBack &&
  unionStatisticsHeader &&
  unionStatisticsTabs &&
  unionStatisticsViewer
) {
  const statisticsLabels = [
  "MEDAGLIERE TEAM",
  "POLE POSITION TEAM %",
  "GIRI VELOCI TEAM %",
  "UTILIZZO VETTURE %",
  "RECORD ASSOLUTI",
  "ASSENZE TEAM %",
  "PENALITÀ TEAM %",
  "RITIRI TEAM %"
];

  const statisticsSections = Array.from(
    unionStatisticsViewer.querySelectorAll(".stats-section")
  );

  const returnButton = document.createElement("button");
  returnButton.type = "button";
  returnButton.textContent = "TORNA ALLE STATISTICHE";
  returnButton.style.cssText =
    "display:block;width:max-content;max-width:100%;" +
    "margin:0 0 24px auto;padding:13px 28px;" +
    "background:#092b1c;color:#fff;border:1px solid #16834d;" +
    "border-radius:12px;font-size:15px;font-weight:900;" +
    "cursor:pointer;";

  unionStatisticsViewer.insertBefore(
    returnButton,
    unionStatisticsViewer.firstChild
  );

  function showStatisticsMenu() {
    unionStatisticsHeader.style.display = "flex";
    unionStatisticsTabs.style.display = "grid";
    unionStatisticsBack.style.display = "block";
    unionStatisticsViewer.style.display = "none";
    returnButton.style.display = "none";

    statisticsSections.forEach(function(section) {
      section.style.display = "none";
    });

    unionStatisticsPanel.scrollTop = 0;
  }

  function showStatisticsSection(index) {
    unionStatisticsHeader.style.display = "flex";
    unionStatisticsTabs.style.display = "none";
    unionStatisticsBack.style.display = "none";
    unionStatisticsViewer.style.display = "block";
    returnButton.style.display = "block";

    statisticsSections.forEach(function(section, i) {
      section.style.display = i === index ? "block" : "none";
    });

    unionStatisticsPanel.scrollTop = 0;
  }

  unionStatisticsTabs.style.cssText =
    "display:grid;" +
    "grid-template-columns:repeat(4,minmax(0,1fr));" +
    "gap:14px;width:100%;max-width:1400px;" +
    "margin:0 auto 24px;";

  statisticsLabels.forEach(function(label, index) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tab-btn saved preloaded";
    btn.textContent = label;
    btn.style.cssText =
      "width:100%;min-width:0;min-height:54px;" +
      "padding:12px 8px;border-radius:12px;" +
      "font-size:clamp(12px,1.5vw,17px);" +
      "font-weight:900;letter-spacing:.6px;" +
      "white-space:normal;text-align:center;" +
      "color:#e0f7ff;" +
      "background:linear-gradient(135deg,#082f49,#0369a1,#075985);" +
            "border:1px solid #e5c35a;" +
      "text-shadow:0 0 8px rgba(56,189,248,.65);" +
      "box-shadow:0 0 14px rgba(56,189,248,.35),0 0 8px rgba(255,215,0,.40);" +
      "cursor:pointer;";

    btn.addEventListener("click", function() {
      showStatisticsSection(index);
    });

    unionStatisticsTabs.appendChild(btn);
  });

  returnButton.addEventListener("click", function() {
    showStatisticsMenu();
  });

  unionStatisticsOpen.addEventListener("click", function() {
    unionStatisticsPanel.style.cssText =
      "display:block;position:fixed;inset:0;z-index:99999;" +
      "width:100%;height:100vh;height:100dvh;max-width:100vw;" +
      "overflow-x:hidden;overflow-y:auto;box-sizing:border-box;" +
      "margin:0;padding:32px 38px;background:#080b12;";

    document.body.style.overflow = "hidden";
    showStatisticsMenu();
  });

  unionStatisticsBack.addEventListener("click", function() {
    unionStatisticsPanel.style.display = "none";
    document.body.style.overflow = "";
  });

  showStatisticsMenu();
}

function renderRacePngTabs() {
  if (!racePngTabs) return;

  racePngTabs.innerHTML = "";

  const raceLeagues = orderedLeagues;

  raceLeagues.forEach(function(league) {
  const btn = document.createElement("button");
  btn.className = "tab-btn saved preloaded";
  btn.type = "button";
  btn.textContent = league;

  btn.addEventListener("click", function() {
  const allLeagueTabs = racePngTabs.querySelectorAll("button");

  allLeagueTabs.forEach(function(tab) {
  tab.classList.remove("active");
});

btn.classList.add("active");

  renderRaceLobbyTabs(league);

  if (racePngImage) {
    racePngImage.src = "";
  }

  if (racePngViewer) {
    racePngViewer.classList.remove("visible");
    racePngViewer.classList.remove("loading");
  }

  if (raceDgPanel) {
  raceDgPanel.style.display = "none";
  raceDgPanel.innerHTML = "";
}
});

  racePngTabs.appendChild(btn);
});
}

function renderRaceLobbyTabs(league) {
  if (!raceLobbyTabs) return;

  raceLobbyTabs.innerHTML = "";

  const lobbies = (lobbiesByLeague[league] || []).filter(function(lobby) {
  const closedFromRace = closedLobbiesForDefinitive[lobby];

  return (
    typeof closedFromRace !== "number" ||
    Number(selectedRacePng) < closedFromRace
  );
});

  lobbies.forEach(function(lobby) {
    const btn = document.createElement("button");
    btn.className = "tab-btn saved preloaded";
    btn.type = "button";
    btn.textContent = lobby;

    btn.addEventListener("click", function() {
  const allLobbyTabs = raceLobbyTabs.querySelectorAll("button");

  allLobbyTabs.forEach(function(tab) {
  tab.classList.remove("active");
});

btn.classList.add("active");

  openRacePng(league, lobby);
});

    raceLobbyTabs.appendChild(btn);
  });
}

function openRacePng(league, lobby) {
  if (!racePngImage || !racePngViewer || !raceLobbyTabs) return;

  const src =
    "/Gare/G" + selectedRacePng + "/" + league + "/" + lobby + ".png";

  const allTabs = raceLobbyTabs.querySelectorAll("button");

  allTabs.forEach(function(btn) {
    btn.classList.remove("active-loading", "active-ready");
  });

  const activeBtn = Array.from(allTabs).find(function(btn) {
    return btn.textContent === lobby;
  });

  if (activeBtn) {
    activeBtn.classList.add("active-loading");
  }

  racePngImage.src = "";
  racePngImage.alt =
    "Classifica Gara " + selectedRacePng + " " + league + " " + lobby;

  racePngViewer.classList.add("visible");
  racePngViewer.classList.add("loading");
  
  if (false && raceDgPanel) {
  raceDgPanel.style.display = "none";
  raceDgPanel.innerHTML = "";

  const dgSrc =
  "/Gare/GAC" + selectedRacePng + "/" + league + "/" + lobby + "-dg.json";

  fetch(dgSrc)
    .then(function(response) {
      if (!response.ok) return null;
      return response.json();
    })
    .then(function(items) {
      if (!Array.isArray(items) || items.length === 0) return;

      let rowsHtml = "";

      items.forEach(function(item) {
  rowsHtml +=
    '<div class="dg-driver-row">' +
      '<span class="dg-driver-name">' +
        escapeHtml(item.pilot || "-") +
      '</span>' +
      '<span class="dg-mini-pill time">' +
        escapeHtml(item.sanction || ("+" + (item.seconds || 0) + " sec")) +
      '</span>' +
    '</div>';
});

raceDgPanel.innerHTML =
  '<div class="dg-accordion">' +
    '<div class="dg-logo-wrap">' +
      '<img src="/union-logo.png" alt="UNION 2026 Logo" />' +
    '</div>' +

    '<div class="dg-accordion-summary">' +
      '<div>' +
        '<div class="dg-accordion-title">PROVVEDIMENTI DIREZIONE GARA</div>' +
        '<div class="dg-accordion-subtitle">Gara ' +
          selectedRacePng +
          ' • ' +
          league +
          ' • ' +
          lobby +
        '</div>' +
      '</div>' +
    '</div>' +

    '<div class="dg-accordion-content">' +
      rowsHtml +
    '</div>' +

    '<div class="dg-signature">La Direzione Gara</div>' +
  '</div>';

raceDgPanel.style.display = "grid";
    })
    .catch(function() {
      raceDgPanel.style.display = "none";
      raceDgPanel.innerHTML = "";
    });
}

  const img = new Image();

  img.onload = function() {
  const waitingPanel = racePngViewer.querySelector(".race-waiting-panel");

  if (waitingPanel) {
    waitingPanel.remove();
  }

  racePngImage.style.display = "block";
  racePngImage.src = src;
  racePngViewer.classList.remove("loading");

    if (activeBtn) {
      activeBtn.classList.remove("active-loading");
      activeBtn.classList.add("active-ready");
    }
  };

  img.onerror = function() {
  racePngViewer.classList.remove("loading");

  racePngImage.src = "";
  racePngImage.style.display = "none";

  let waitingPanel = racePngViewer.querySelector(".race-waiting-panel");

  if (!waitingPanel) {
    waitingPanel = document.createElement("div");
    waitingPanel.className = "race-waiting-panel";
    racePngViewer.appendChild(waitingPanel);
  }

  waitingPanel.innerHTML =
    '<div class="race-waiting-pill">RISULTATI IN ATTESA</div>' +
    '<div class="race-waiting-title">CLASSIFICA NON ANCORA DISPONIBILE</div>' +
    '<div class="race-waiting-meta">GARA ' +
      selectedRacePng +
      ' &nbsp;•&nbsp; ' +
      escapeHtml(league) +
      ' &nbsp;•&nbsp; ' +
      escapeHtml(lobby) +
    '</div>' +
    '<div class="race-waiting-text">La classifica definitiva sarà pubblicata dopo la verifica e la validazione dei dati da parte della Direzione Gara</div>';

  if (activeBtn) {
    activeBtn.classList.remove("active-loading");
  }
};

  img.src = src;

  // Chiude eventuale classifica assoluta aperta
activeLeague = null;
renderTabs();

if (iframeWrap) {
  iframeWrap.classList.remove("visible");
}

if (frame) {
  frame.innerHTML = "";
}

if (movementsWrap) {
  movementsWrap.classList.remove("visible");
  movementsWrap.innerHTML = "";
}
  
  if (bootingPanel) bootingPanel.style.display = "none";
  if (homePanel) homePanel.style.display = "none";
}

if (racePngSelect) {
  racePngSelect.value = selectedRacePng;

  racePngSelect.addEventListener("change", function() {
    selectedRacePng = racePngSelect.value;
    renderRacePngTabs();
    if (raceLobbyTabs) {
  raceLobbyTabs.innerHTML = "";
}
    if (racePngTabs) {
  const allLeagueTabs = racePngTabs.querySelectorAll("button");

  allLeagueTabs.forEach(function(tab) {
    tab.classList.remove("active-loading", "active-ready");
  });
}
    if (racePngImage) racePngImage.src = "";
    if (racePngViewer) {
  racePngViewer.classList.remove("visible");
  racePngViewer.classList.remove("loading");
}
  if (raceDgPanel) {
  raceDgPanel.style.display = "none";
  raceDgPanel.innerHTML = "";
}
  });
}

renderRacePngTabs();

    let activeLeague = null;

    function escapeHtml(value) {
      return String(value == null ? "" : value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }

    function finishBoot() {
  if (bootingPanel) {
    bootingPanel.style.display = "none";
  }

  if (homePanel) {
  homePanel.style.display = "none";
}
}

    function renderLeagueMovements(league) {
  if (!movementsWrap) return;

  if (!isMovementRoundForHtml) {
    movementsWrap.classList.remove("visible");
    movementsWrap.innerHTML = "";
    return;
  }

  const summary = movementSummaryByLeague[league] || {
    promotedIn: [],
    relegatedFrom: [],
    promotedFrom: [],
    relegatedIn: [],
  };

  const sections = [];

const promotedInGroups = {};
const relegatedFromGroups = {};

summary.promotedIn.forEach(function(item) {
  if (!promotedInGroups[item.toLeague]) {
    promotedInGroups[item.toLeague] = [];
  }

  promotedInGroups[item.toLeague].push(item);
});

summary.relegatedFrom.forEach(function(item) {
  if (!relegatedFromGroups[item.toLeague]) {
    relegatedFromGroups[item.toLeague] = [];
  }

  relegatedFromGroups[item.toLeague].push(item);
});

Object.entries(promotedInGroups).forEach(([targetLeague, items]) => {
  sections.push({
    title: "Promossi in " + targetLeague,
    type: "promote",
    items,
  });
});

Object.entries(relegatedFromGroups).forEach(([targetLeague, items]) => {
  sections.push({
    title: "Retrocessi in " + targetLeague,
    type: "relegate",
    items,
  });
});

  const promotedFromGroups = {};

  summary.promotedFrom.forEach(function(item) {
    if (!promotedFromGroups[item.fromLeague]) {
      promotedFromGroups[item.fromLeague] = [];
    }

    promotedFromGroups[item.fromLeague].push(item);
  });

  Object.keys(promotedFromGroups).forEach(function(sourceLeague) {
    sections.push({
      title: "Promossi da " + sourceLeague,
      type: "promote",
      items: promotedFromGroups[sourceLeague],
    });
  });

  const relegatedInGroups = {};

  summary.relegatedIn.forEach(function(item) {
    if (!relegatedInGroups[item.toLeague]) {
      relegatedInGroups[item.toLeague] = [];
    }

    relegatedInGroups[item.toLeague].push(item);
  });

  Object.keys(relegatedInGroups).forEach(function(destinationLeague) {
    sections.push({
      title: "Retrocessi in " + destinationLeague,
      type: "relegate",
      items: relegatedInGroups[destinationLeague],
    });
  });

  let inner = "";

  inner += '<details class="movements-details">';
  inner += '<summary class="movements-summary">';
  inner +=
    '<span><span style="color:#22c55e;">PROMOZIONI</span> - <span style="color:#ef4444;">RETROCESSIONI</span></span>';
  inner +=
    '<span style="opacity:0.78; font-size:12px;">Tap / Click</span>';
  inner += "</summary>";

  inner += '<div class="movements-content">';

  let hasMovements = false;

  sections.forEach(function(section) {
    if (!Array.isArray(section.items) || section.items.length === 0) {
      return;
    }

    hasMovements = true;

    const labelClass =
      section.type === "promote"
        ? "movements-label-promote"
        : "movements-label-relegate";

    const arrowClass =
      section.type === "promote"
        ? "movement-arrow-up"
        : "movement-arrow-down";

    const arrow =
      section.type === "promote"
        ? "↑"
        : "↓";

    const badgeClass =
      section.type === "promote"
        ? "movement-driver-badge movement-driver-badge-promote"
        : "movement-driver-badge movement-driver-badge-relegate";

    inner += '<div class="movements-row">';

    inner += '<div class="' + labelClass + '">';
    inner +=
      '<span class="movement-arrow ' +
      arrowClass +
      '">' +
      arrow +
      "</span>";
    inner += escapeHtml(section.title);
    inner += "</div>";

    inner += '<div class="movements-list">';

    section.items.forEach(function(item) {
      inner +=
        '<div class="' +
        badgeClass +
        '">' +
        '<span class="movement-driver-dot"></span>' +
        escapeHtml(item.driverName) +
        "</div>";
    });

    inner += "</div>";
    inner += "</div>";
  });

  if (!hasMovements) {
    inner += '<div class="movements-empty">';
    inner += "Nessuna promozione o retrocessione per questa lega.";
    inner += "</div>";
  }

  inner += '<div class="movements-note">';
  inner += "Movimenti ufficiali collegati a questa lega.";
  inner += "</div>";

  inner += "</div>";
  inner += "</details>";

  movementsWrap.innerHTML = inner;
  movementsWrap.classList.add("visible");
}

    function renderTabs() {
  const existingButtons = tabs.querySelectorAll("[data-league]");

  existingButtons.forEach(function(btn) {
    const league = btn.getAttribute("data-league");
    const hasPage = !!(pages[league] && String(pages[league]).trim());

    btn.className =
      "tab-btn" +
      (hasPage ? " saved preloaded" : "") +
      (activeLeague === league ? " active" : "");

    btn.innerHTML = hasPage
      ? league + ' <span class="tab-check">✓</span>'
      : league + ' <span class="tab-missing">—</span>';

    btn.disabled = !hasPage;
    btn.title = hasPage ? "Apri " + league : league + " non salvata";

    if (hasPage && !btn.dataset.bound) {
      btn.addEventListener("click", function() {
        openLeague(league);
      });

      btn.dataset.bound = "true";
    }
  });
}

    function openLeague(league) {
      if (!pages[league]) return;

      activeLeague = league;
      renderTabs();
      // Chiude eventuale classifica gara PNG aperta
if (racePngViewer) {
  racePngViewer.classList.remove("visible");
  racePngViewer.classList.remove("loading");
}

if (racePngImage) {
  racePngImage.src = "";
}

if (raceDgPanel) {
  raceDgPanel.style.display = "none";
  raceDgPanel.innerHTML = "";
}

if (racePngTabs) {
  racePngTabs.querySelectorAll("button").forEach(function(btn) {
    btn.classList.remove("active-loading", "active-ready");
  });
}

if (raceLobbyTabs) {
  raceLobbyTabs.innerHTML = "";
}

      if (bootingPanel) {
  bootingPanel.style.display = "none";
}

if (homePanel) {
  homePanel.style.display = "none";
}

iframeWrap.classList.add("visible");
      const parser = new DOMParser();
const parsed = parser.parseFromString(pages[league], "text/html");

const styles = Array.from(parsed.head.querySelectorAll("style"))
  .map((style) => style.outerHTML)
  .join("");

const bodyContent = parsed.body.innerHTML;

frame.innerHTML = styles + bodyContent;

// UNION - Pulsante download PDF classifica generale
const pdfMetaPill = Array.from(frame.querySelectorAll("div")).find(
  function(el) {
    return el.children.length === 0 &&
      /^Lega .+ • [0-9]+ piloti$/.test(el.textContent.trim());
  }
);

if (pdfMetaPill && ${officialRaceForExport === 5 ? "true" : "false"}) {
  const pdfPillWrap = document.createElement("div");

  pdfPillWrap.style.cssText =
    "display:flex;flex-direction:column;align-items:stretch;gap:8px;flex-shrink:0;";

  pdfMetaPill.parentNode.insertBefore(pdfPillWrap, pdfMetaPill);
  pdfPillWrap.appendChild(pdfMetaPill);

  const pdfButton = document.createElement("button");

  pdfButton.id = "unionDownloadPdf";
  pdfButton.type = "button";
  pdfButton.style.cssText = pdfMetaPill.style.cssText;

  pdfButton.style.cssText +=
    ";display:flex;align-items:center;justify-content:center;gap:8px;" +
    "width:100%;cursor:pointer;color:#ffffff;" +
    "background:linear-gradient(180deg,#8b202b,#451019);" +
    "border:1px solid #ef5350;" +
    "box-shadow:0 0 12px rgba(239,68,68,.30);";

  pdfButton.innerHTML =
    '<svg width="20" height="22" viewBox="0 0 24 28" aria-hidden="true">' +
    '<path d="M2 1H15L22 8V27H2Z" fill="#dc2626" stroke="#ffaaaa"/>' +
    '<path d="M15 1V8H22" fill="none" stroke="#fff"/>' +
    '<text x="12" y="21" fill="#fff" font-size="8" font-weight="bold" text-anchor="middle">PDF</text>' +
    '</svg><span>SCARICA PDF</span>';

  pdfPillWrap.appendChild(pdfButton);

  pdfButton.style.height = pdfMetaPill.getBoundingClientRect().height + "px";
  pdfButton.style.boxSizing = "border-box";
  pdfButton.style.paddingTop = "0";
    pdfButton.style.paddingBottom = "0";

  // PDF nascosto fino alla verifica di disponibilità
  pdfButton.style.display = "none";

  const pdfFileName = league.split(" ").join("-") + ".pdf";
  const pdfUrl = "/Classifiche/PDF/" + pdfFileName;

  fetch(pdfUrl, {
    method: "HEAD",
    cache: "no-store"
  })
    .then(function(response) {
      const contentType = response.headers.get("content-type") || "";

      if (
        response.ok &&
        contentType.includes("application/pdf") &&
        activeLeague === league &&
        pdfButton.isConnected
      ) {
        pdfButton.style.display = "flex";
      }
    })
    .catch(function() {
      pdfButton.style.display = "none";
    });

  pdfButton.addEventListener("click", function() {
    const downloadLink = document.createElement("a");
    downloadLink.href = pdfUrl;
    downloadLink.download = pdfFileName;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    downloadLink.remove();
  });
}
// UNION - Linea ex aequo: solo smartphone in verticale
const mobileTieStyle = document.createElement("style");

mobileTieStyle.textContent =
  '@media (pointer: coarse) and (orientation: portrait) {' +
  ' #leagueFrame span[style*="right: -5px"][style*="width: 1.5px"] {' +
  ' right: 8px !important;' +
  ' }' +
  '}';

frame.appendChild(mobileTieStyle);

const mobileScrollArrow = frame.querySelector(".mobile-scroll-arrow");
const horizontalScrollWrap = mobileScrollArrow?.nextElementSibling;

if (mobileScrollArrow && horizontalScrollWrap) {
  const updateMobileScrollArrow = () => {
    const scrollLeft = horizontalScrollWrap.scrollLeft;
    const clientWidth = horizontalScrollWrap.clientWidth;
    const scrollWidth = horizontalScrollWrap.scrollWidth;

    const isAtRight =
      scrollLeft + clientWidth >= scrollWidth - 4;

    mobileScrollArrow.style.setProperty(
      "opacity",
      isAtRight ? "0" : "1",
      "important"
    );
  };

  horizontalScrollWrap.addEventListener(
    "scroll",
    updateMobileScrollArrow,
    { passive: true }
  );

  updateMobileScrollArrow();
}

const standingsTable = frame.querySelector(".absolute-standings-table");
const standingsWrap = standingsTable?.parentElement;
const standingsHead = standingsTable?.querySelector("thead");

if (standingsTable && standingsWrap && standingsHead) {
  const floatingHeaderWrap = document.createElement("div");

  floatingHeaderWrap.style.position = "fixed";
  floatingHeaderWrap.style.top = "0";
  floatingHeaderWrap.style.overflow = "hidden";
  floatingHeaderWrap.style.zIndex = "99998";
  floatingHeaderWrap.style.display = "none";
  floatingHeaderWrap.style.pointerEvents = "none";

  const floatingTable = standingsTable.cloneNode(true);

  floatingTable.querySelector("tbody")?.remove();

  floatingTable.style.width = standingsTable.scrollWidth + "px";
  floatingTable.style.minWidth = standingsTable.scrollWidth + "px";
  floatingTable.style.margin = "0";

  floatingHeaderWrap.appendChild(floatingTable);
  document.body.appendChild(floatingHeaderWrap);

  const updateFloatingHeader = () => {
  const tableRect = standingsTable.getBoundingClientRect();
  const wrapRect = standingsWrap.getBoundingClientRect();
  const headHeight = standingsHead.getBoundingClientRect().height;

  const isLandscapeMobile =
  window.matchMedia("(orientation: landscape)").matches &&
  window.matchMedia("(pointer: coarse)").matches;

  // In landscape mobile NON usiamo l'header flottante
  if (isLandscapeMobile) {
    floatingHeaderWrap.style.display = "none";
    return;
  }

  const shouldShow =
    tableRect.top < 0 &&
    tableRect.bottom > headHeight;

  if (!shouldShow) {
    floatingHeaderWrap.style.display = "none";
    return;
  }

  floatingHeaderWrap.style.display = "block";

  floatingHeaderWrap.style.left =
    (wrapRect.left + standingsWrap.clientLeft) + "px";

  floatingHeaderWrap.style.width =
    wrapRect.width + "px";

  floatingHeaderWrap.style.height =
    headHeight + "px";

  floatingTable.style.transform =
    "translateX(-" + standingsWrap.scrollLeft + "px)";
};

window.addEventListener("scroll", updateFloatingHeader, {
  passive: true
});

standingsWrap.addEventListener("scroll", updateFloatingHeader, {
  passive: true
});

window.addEventListener("resize", updateFloatingHeader);

updateFloatingHeader();
}

if (window.matchMedia("(max-width: 700px)").matches) {
  const allNodes = Array.from(frame.querySelectorAll("*"));

  const seasonNode = allNodes.find((el) => {
    const text = (el.textContent || "").trim().toUpperCase();
    return text === "UNION 2026 • ROUND 2";
  });

  if (seasonNode) {
    let row = seasonNode.parentElement;

    for (let i = 0; i < 8 && row; i++) {
      const children = Array.from(row.children);
      const rowText = (row.textContent || "").toUpperCase();

      if (
        children.length >= 2 &&
        rowText.includes("UNION 2026 • ROUND 2")
      ) {
        row.style.setProperty("display", "grid", "important");
        row.style.setProperty("grid-template-columns", "1fr", "important");
        row.style.setProperty("gap", "8px", "important");
        row.style.setProperty("align-items", "start", "important");
        row.style.setProperty("justify-content", "start", "important");

        children.forEach((child) => {
          child.style.setProperty("width", "100%", "important");
          child.style.setProperty("max-width", "100%", "important");
          child.style.setProperty("white-space", "normal", "important");
          child.style.setProperty("text-align", "left", "important");
        });

        break;
      }

      row = row.parentElement;
    }
  }
}

document.title = "UNION 2026 - " + league;

renderLeagueMovements(league);
    }

    renderTabs();

    if (window.requestAnimationFrame) {
      window.requestAnimationFrame(function() {
        window.requestAnimationFrame(function() {
          finishBoot();
        });
      });
    } else {
      setTimeout(finishBoot, 80);
    }

// UNION - Apertura e chiusura classifiche provvisorie
(function () {
  // Gara attualmente in corso
  const unionProvisionalRace = ${currentRace};

  // UNION - Calendario provvisorie
  const unionProvisionalMondays = {
    1: "2026-09-21",
    2: "2026-10-05",
    3: "2026-10-19",
    4: "2026-11-02",
    5: "2026-11-16"
  };

  const unionProvisionalMonday =
    unionProvisionalMondays[unionProvisionalRace] || "2026-10-19";

  const unionMondayParts = unionProvisionalMonday
    .split("-")
    .map(Number);

  const unionMondayDate = new Date(
    unionMondayParts[0],
    unionMondayParts[1] - 1,
    unionMondayParts[2]
  );

  document.querySelectorAll(".union-provisional-day").forEach(function (button, index) {
    const date = new Date(unionMondayDate);
    date.setDate(unionMondayDate.getDate() + index);

    const dateLabel =
      String(date.getDate()).padStart(2, "0") +
      "/" +
      String(date.getMonth() + 1).padStart(2, "0");

    const dayName = button.textContent.trim();

    button.innerHTML =
      '<span class="union-provisional-day-name">' + dayName + '</span>' +
      '<span class="union-provisional-day-date">' + dateLabel + '</span>';
  });

  const openButton = document.getElementById("unionProvisionalOpen");
  const modal = document.getElementById("unionProvisionalModal");
  const closeButton = document.getElementById("unionProvisionalClose");
  const dialog = modal ? modal.querySelector(".union-provisional-modal") : null;

  const lobbiesContainer = document.getElementById("unionProvisionalLobbies");
  const viewerContainer = document.getElementById("unionProvisionalViewer");

  if (
    !openButton ||
    !modal ||
    !closeButton ||
    !dialog ||
    !lobbiesContainer ||
    !viewerContainer
  ) return;

  // Associazione lobby -> nome originale del PNG
  const unionProvisionalFiles = {
  A1: "A1_STAR_PROVVISORIA.png",
  A2: "A2_ELITE_PROVVISORIA.png",
  A3: "A3_PRO_GOLD_PROVVISORIA.png",
  A4: "A4_PRO_SILVER_PROVVISORIA.png",
  A5: "A5_STAR_PROVVISORIA.png",
  A6: "A6_PRO_AMA_PROVVISORIA.png",
  A7: "A7_AMA_PROVVISORIA.png",
  A8: "A8_ELITE_PROVVISORIA.png",
  A9: "A9_PRO_SILVER_PROVVISORIA.png",
  A10: "A10_STAR_PROVVISORIA.png",
  A11: "A11_AMA_PROVVISORIA.png",
  A12: "A12_ELITE_PROVVISORIA.png",
  A13: "A13_PRO_SILVER_PROVVISORIA.png",
  A14: "A14_PRO_GOLD_PROVVISORIA.png",
  A15: "A15_PRO_AMA_PROVVISORIA.png",
  A16: "A16_PRO_AMA_PROVVISORIA.png",
  A17: "A17_STAR_PROVVISORIA.png",
  A18: "A18_ELITE_PROVVISORIA.png",
  A19: "A19_AMA_PROVVISORIA.png",
  A20: "A20_PRO_AMA_PROVVISORIA.png",
  A21: "A21_PRO_GOLD_PROVVISORIA.png",
  A22: "A22_PRO_SILVER_PROVVISORIA.png",
  A23: "A23_AMA_PROVVISORIA.png",
  A24: "A24_PRO_GOLD_PROVVISORIA.png",
  A25: "A25_PRO_SILVER_PROVVISORIA.png",
  A26: "A26_PRO_AMA_PROVVISORIA.png",
  A27: "A27_AMA_PROVVISORIA.png",
  A28: "A28_PRO_GOLD_PROVVISORIA.png",
  A29: "A29_STAR_PROVVISORIA.png",
  A30: "A30_ELITE_PROVVISORIA.png",
  A31: "A31_PRO_GOLD_PROVVISORIA.png",
  A32: "A32_PRO_AMA_PROVVISORIA.png",
  A33: "A33_AMA_PROVVISORIA.png",
  A34: "A34_STAR_PROVVISORIA.png",
  A35: "A35_ELITE_PROVVISORIA.png",
  A36: "A36_PRO_SILVER_PROVVISORIA.png"
};

  let previousFocus = null;
  let unionSelectedProvisionalDay = "lunedi";
  const unionProvisionalDayButtons =
  document.querySelectorAll(".union-provisional-day");

unionProvisionalDayButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    if (button.disabled) return;

    unionSelectedProvisionalDay =
      button.getAttribute("data-day") || "lunedi";

    unionProvisionalDayButtons.forEach(function (dayButton) {
      const active = dayButton === button;
      dayButton.classList.toggle("active", active);
      dayButton.setAttribute("aria-pressed", String(active));
    });

    // Aggiorna le lobby disponibili per la giornata
    showProvisionalLobbies();

    // Apre direttamente la prima lobby disponibile
    const firstLobby = Array.from(
      lobbiesContainer.querySelectorAll(".union-provisional-lobby")
    ).find(function (lobbyButton) {
      return !lobbyButton.hidden &&
        lobbyButton.style.display !== "none";
    });

    if (firstLobby) {
      const lobbyId = firstLobby.getAttribute("data-lobby");
      if (lobbyId) showProvisionalImage(lobbyId);
    }
  });
});

  function showProvisionalLobbies() {
  viewerContainer.hidden = true;
viewerContainer.innerHTML = "";
lobbiesContainer.hidden = true;
dialog.classList.remove("union-viewing-png");

  const dayRanges = {
    lunedi: [1, 7],
    martedi: [8, 15],
    mercoledi: [16, 22],
    giovedi: [23, 30],
    venerdi: [31, 36]
  };

  const range =
    dayRanges[unionSelectedProvisionalDay] || dayRanges.lunedi;

  lobbiesContainer
    .querySelectorAll(".union-provisional-lobby")
    .forEach(function (button) {
      const lobby = button.getAttribute("data-lobby") || "";
      const number = Number(lobby.replace("A", ""));

      const closedLobbies = ${JSON.stringify(championshipState.closedLobbies || {})};
const closedFromRace = closedLobbies[lobby];

const isVisible =
  number >= range[0] &&
  number <= range[1] &&
  (
    typeof closedFromRace !== "number" ||
    unionProvisionalRace < closedFromRace
  );

button.hidden = !isVisible;
button.style.display = isVisible ? "" : "none";
    });
}

  function showProvisionalImage(lobby) {
    const fileName = unionProvisionalFiles[lobby];
if (!fileName) return;

const lobbyNumber = Number(lobby.replace("A", ""));

const dayFolder =
  lobbyNumber <= 7 ? "lunedì" :
  lobbyNumber <= 15 ? "martedì" :
  lobbyNumber <= 22 ? "mercoledì" :
  lobbyNumber <= 30 ? "giovedì" :
  "venerdì";

const imagePath =
  "/Provvisorie/G" +
  unionProvisionalRace +
  "/" +
  dayFolder +
  "/" +
  encodeURIComponent(fileName);

    // Creiamo gli elementi senza modificare il resto del portale
    const wrapper = document.createElement("div");
    wrapper.className = "union-provisional-image-view";

    
    const navigation = document.createElement("div");
    navigation.className = "union-provisional-navigation";

    const backButton = document.createElement("button");
    backButton.type = "button";
    backButton.className = "union-provisional-back";
    backButton.textContent = "← CAMBIA GIORNO";
    backButton.addEventListener("click", function () {
      showProvisionalLobbies();
    });

    const dayHeading = document.createElement("div");
    dayHeading.className = "union-provisional-current-day";

    const dayNames = {
      lunedi: "LUNEDÌ",
      martedi: "MARTEDÌ",
      mercoledi: "MERCOLEDÌ",
      giovedi: "GIOVEDÌ",
      venerdi: "VENERDÌ"
    };

    const dayIndex = ["lunedi", "martedi", "mercoledi", "giovedi", "venerdi"]
      .indexOf(unionSelectedProvisionalDay);

    const selectedDate = new Date(unionMondayDate);
    selectedDate.setDate(selectedDate.getDate() + Math.max(0, dayIndex));

    const formattedDate = selectedDate.toLocaleDateString("it-IT", {
      day: "2-digit",
      month: "long"
    }).toUpperCase();

    dayHeading.innerHTML =
      '<span>GARA ' + unionProvisionalRace + ' · CLASSIFICHE PROVVISORIE</span>' +
      '<strong>' +
      dayNames[unionSelectedProvisionalDay] + ' ' + formattedDate +
      '</strong>';

    const lobbyNavigation = document.createElement("div");
    lobbyNavigation.className = "union-provisional-quick-lobbies";

    lobbiesContainer
      .querySelectorAll(".union-provisional-lobby")
      .forEach(function (button) {
        if (button.hidden || button.style.display === "none") return;

        const lobbyId = button.getAttribute("data-lobby");
        if (!lobbyId) return;

        const quickButton = document.createElement("button");
        quickButton.type = "button";
        quickButton.className = "union-provisional-quick-lobby";
        quickButton.textContent = lobbyId;

        if (lobbyId === lobby) {
          quickButton.classList.add("active");
          quickButton.setAttribute("aria-current", "true");
        }

        quickButton.addEventListener("click", function () {
          showProvisionalImage(lobbyId);
        });

        lobbyNavigation.appendChild(quickButton);
      });

    navigation.appendChild(backButton);
    navigation.appendChild(dayHeading);
    navigation.appendChild(lobbyNavigation);


    const image = document.createElement("img");
    image.className = "union-provisional-result-image";
    image.src = imagePath;
    image.alt = "Classifica provvisoria " + lobby;
    image.loading = "eager";

    image.addEventListener("error", function () {
      image.replaceWith(
        document.createTextNode(
          "Impossibile caricare il PNG della lobby " + lobby + "."
        )
      );
    });

        wrapper.appendChild(navigation);
    wrapper.appendChild(image);

    viewerContainer.innerHTML = "";
    viewerContainer.appendChild(wrapper);

    lobbiesContainer.hidden = true;
viewerContainer.hidden = false;

// Chiude a tendina il banner UNION/APEX
dialog.classList.add("union-viewing-png");

// Porta la visualizzazione all'inizio della classifica
requestAnimationFrame(function () {
  viewerContainer.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
});
  }

  // Collegamento delle sette lobby del lunedì
  lobbiesContainer.querySelectorAll(".union-provisional-lobby").forEach(function (button) {
    button.addEventListener("click", function () {
      const lobby = button.getAttribute("data-lobby");
      if (lobby) {
        showProvisionalImage(lobby);
      }
    });
  });

  function openProvisionalModal() {
  unionSelectedProvisionalDay = "lunedi";

unionProvisionalDayButtons.forEach(function (button) {
  const isMonday = button.getAttribute("data-day") === "lunedi";
  button.classList.toggle("active", isMonday);
  button.setAttribute("aria-pressed", String(isMonday));
});
    previousFocus = document.activeElement;
    showProvisionalLobbies();
    modal.hidden = false;
    dialog.focus();
  }

  function closeProvisionalModal() {
    modal.hidden = true;
    showProvisionalLobbies();

    if (previousFocus && typeof previousFocus.focus === "function") {
      previousFocus.focus();
    }
  }

  openButton.addEventListener("click", openProvisionalModal);
  closeButton.addEventListener("click", closeProvisionalModal);

  modal.addEventListener("click", function (event) {
    if (event.target === modal) {
      closeProvisionalModal();
    }
  });

  document.addEventListener("keydown", function (event) {
    if (modal.hidden) return;

    if (event.key === "Escape") {
      closeProvisionalModal();
    }

    if (event.key === "Tab") {
      const focusable = Array.from(
        modal.querySelectorAll(
          'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
        )
      );

      if (!focusable.length) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
})();

    // SPLASH SCREEN

setTimeout(() => {
  const splash = document.getElementById("splashScreen");
  if (splash) splash.style.display = "none";
}, 8000);
    </script>

<div id="prtAccessCounterBox">
  <div class="prtAccessCounterLabel">👁️ ACCESSI PORTALE UNION</div>
  <div id="prtAccessCounterNumber" class="prtAccessCounterNumber"></div>
</div>

<style>
#prtAccessCounterBox{
  display:none;
  position:fixed;
  right:160px;
bottom:150px;
  z-index:9999;
  padding:12px 16px;
  border-radius:16px;
  background:rgba(5,10,25,.88);
  border:1px solid rgba(255,255,255,.18);
  box-shadow:0 0 22px rgba(0,180,255,.22);
  color:#fff;
  text-align:center;
  font-family:Arial,sans-serif;
  opacity:0;
animation: unionCounterSplash 6.6s ease 1s forwards;
}

@keyframes unionCounterSplash {
  0% {
    opacity: 0;
  }

  10% {
    opacity: 1;
  }

  85% {
    opacity: 1;
  }

  100% {
    opacity: 0;
  }
}

.prtAccessCounterLabel{
  font-size:11px;
  font-weight:800;
}

.prtAccessCounterNumber{
  margin-top:4px;
  font-size:26px;
  font-weight:900;
}

@media (orientation: portrait){
  #prtAccessCounterBox{
  left:auto;
  right:8%;
  bottom:20%;
  transform:none;
  width:auto;
  min-width:220px;
padding:12px 16px;
border-radius:16px;
}

.prtAccessCounterLabel{
  font-size:11px;
}

.prtAccessCounterNumber{
  margin-top:4px;
  font-size:30px;
}
}
@media (orientation: landscape) and (pointer: coarse) {
  #prtAccessCounterBox {
    left: 65% !important;
    right: auto !important;
  }
}
@media (orientation: portrait) {

  .hero-subtitle,
  .absolute-rank-hint {
    display: none !important;
  }

  .hero-badge {
    font-size: 22px !important;
    padding: 12px 22px !important;
  }

  .tabs {
    grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
    gap: 10px !important;
  }

  .tab-btn {
    font-size: 20px !important;
    font-weight: 900 !important;
  }

  .apex-header-logo {
    flex-basis: 100% !important;
    width: 100% !important;
    margin-top: 10px !important;
    justify-content: center !important;
  }

  .alphabetical-hint {
    display: none !important;
  }

  .app-header-side-label {
  position: absolute !important;
  right: 18px !important;
  top: 42px !important;
  bottom: auto !important;
  margin: 0 !important;
  z-index: 5 !important;
}

.absolute-standings-table th:nth-child(1),
.absolute-standings-table td:nth-child(1) {
  font-size: 18px !important;
}

.absolute-standings-table th:nth-child(2),
.absolute-standings-table td:nth-child(2) {
  font-size: 16px !important;
  transform: translateX(-24px);
}

.absolute-standings-table th:nth-child(2) span,
.absolute-standings-table td:nth-child(2) span {
  font-size: 15px !important;
}

.absolute-standings-table th:nth-child(3),
.absolute-standings-table td:nth-child(3) {
  font-size: 18px !important;
  font-weight: 800 !important;
  transform: translateX(-24px);
}

.absolute-standings-table th:nth-child(4),
.absolute-standings-table td:nth-child(4) {
  font-size: 19px !important;
  font-weight: 900 !important;
  transform: translateX(-24px);
}

.mobile-scroll-arrow {
  display: block !important;
  position: sticky !important;
  right: 10px !important;
  top: 52vh !important;
  width: 0 !important;
  height: 0 !important;
  margin-left: auto !important;
  overflow: visible !important;
  z-index: 99999 !important;

  font-size: 34px !important;
  font-weight: 900 !important;
  line-height: 1 !important;

  color: #ffd700 !important;
  text-shadow:
    0 0 8px rgba(255,215,0,0.85),
    0 0 18px rgba(255,215,0,0.50);

  pointer-events: none !important;
}

.race-lobby-tabs {
  grid-template-columns: repeat(6, 1fr) !important;
  gap: 6px !important;
}

.race-lobby-tabs .tab-btn {
  font-size: 15px !important;
  padding: 7px 5px !important;
  min-height: 0 !important;

  background: linear-gradient(
    180deg,
    rgba(115, 70, 190, 0.95),
    rgba(55, 30, 105, 0.95)
  ) !important;

  border-color: rgba(180, 125, 255, 0.75) !important;
  box-shadow: 0 0 14px rgba(150, 90, 255, 0.22) !important;
  color: #ffffff !important;
}
  .race-lobby-tabs .tab-btn.active,
.race-lobby-tabs .tab-btn.active-ready {
  background: linear-gradient(
    180deg,
    rgba(255,215,0,0.30),
    rgba(90,55,120,0.95)
  ) !important;

  border-color: rgba(255,235,80,1) !important;

  box-shadow:
    0 0 10px rgba(255,230,60,0.95),
    0 0 26px rgba(255,195,0,0.70),
    inset 0 0 18px rgba(255,225,70,0.18) !important;

  color: #ffffff !important;
}

}

}
</style>

<script>
(function(){
  const BASE_VISITS = 0;
const NAMESPACE = "prt-s2k26";
const COUNTER_NAME = "accessi-portale-union";

  const boxEl = document.getElementById("prtAccessCounterBox");
  const numberEl = document.getElementById("prtAccessCounterNumber");

  fetch("/api/portal-counter")
    .then(r => r.json())
    .then(data => {
      const realVisits = Number(data?.count || data?.value || 0);

      numberEl.textContent =
        (BASE_VISITS + realVisits).toLocaleString("it-IT");

      boxEl.style.display = "block";

      setTimeout(() => {
        boxEl.style.opacity = "0";

        setTimeout(() => {
          boxEl.style.display = "none";
        }, 2600);
      }, 4500);
    })
    .catch(() => {
      numberEl.textContent = BASE_VISITS.toLocaleString("it-IT");

      boxEl.style.display = "block";

      setTimeout(() => {
        boxEl.style.opacity = "0";

        setTimeout(() => {
          boxEl.style.display = "none";
        }, 2600);
      }, 4500);
    });
})();
</script>

</body>
</html>`

  const outputHtml = preview
  ? html.replace(
      "<head>",
      `<head>
<base href="${window.location.origin}/">`
    )
  : html

const blob = new Blob([outputHtml], { type: "text/html;charset=utf-8" })
const url = URL.createObjectURL(blob)

if (preview) {
  window.open(url, "_blank", "noopener,noreferrer")

  setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 60000)

  return
}

try {
  const a = document.createElement("a")
  a.href = url
  a.download = "portal.html"
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
} finally {
  URL.revokeObjectURL(url)
}
}

function openExportModal(type: "png" | "championship-html") {
  const circuitByRace: Record<number, string> = {
    1: "Red Bull Ring",
    2: "Watkins Glen",
    3: "Suzuka Circuit",
    4: "Autopolis",
    5: "Nürburgring GP",
  }

  const selectedLeagueRows = driverChampionshipByLeague[selectedLeague] || []

const latestRaceWithResults = [1, 2, 3, 4, 5]
  .filter((raceNumber) =>
    selectedLeagueRows.some((driver) => driver.raceResults[raceNumber] != null)
  )
  .pop()

setExportTextsDraft({
  ...exportTexts,
  mainTitle:
    type === "championship-html"
      ? `UNION 2026 - ROUND 2 | ${selectedLeague}`
      : unionFinalsMode
        ? `UNION 2026 - ROUND 2 | FINALE ${selectedLeague}`
        : `UNION 2026 - ROUND 2 | LEGA ${selectedLeague}`,
  sideLabel:
    type === "championship-html"
      ? latestRaceWithResults
        ? `STANDINGS • GARA ${latestRaceWithResults}`
        : "ELENCO PILOTI"
      : unionFinalsMode
        ? "Barcelona GP"
        : circuitByRace[currentRace] || exportTexts.sideLabel,
})

  setPendingHeaderExportType(type)
  setShowExportModal(true)
}

  async function confirmHeaderExport() {
  const nextTexts = {
    mainTitle: (exportTextsDraft.mainTitle || "UNION RACE TOOL").trim(),
    sideLabel: (exportTextsDraft.sideLabel || "Circuito UNION").trim(),
    subtitle: (exportTextsDraft.subtitle || "UNION Timing Assistant").trim(),
  }

  setExportTexts(nextTexts)
  setShowExportModal(false)

  await new Promise((resolve) => setTimeout(resolve, 80))

  if (pendingHeaderExportType === "png") {
    await performExportTablePng()
  } else if (pendingHeaderExportType === "championship-html") {
    await downloadChampionshipHtmlExport()
  }

  setPendingHeaderExportType(null)
}


function prepareManualLobbyImport() {
  if (!manualImportValidated) {
    setManualImportError("Devi prima verificare il JSON.")
    return
  }

  if (savedLeagueInCurrentRace) {
    setManualImportError(
      "Questa lobby è già salvata. Non è possibile sovrascriverla tramite importazione manuale."
    )
    return
  }

  try {
    const data = JSON.parse(manualImportJson) as {
      schemaVersion: number
      unionMeta: UnionMeta
      rows: ExtractRow[]
      qualiRows: QualiRow[]
    }

    if (data.schemaVersion !== 1) {
      throw new Error("Versione dello schema non supportata.")
    }

    const normalizeLobby = (value: string) =>
      String(value || "")
        .trim()
        .toUpperCase()
        .replace(/^A0+/, "A")

            if (
      data.unionMeta.lega !== selectedLeague ||
      (unionFinalsMode
        ? !["FINALE"].includes(
    String(data.unionMeta.gara).trim().toUpperCase()
  )
        : Number(data.unionMeta.gara) !== currentRace ||
          normalizeLobby(data.unionMeta.lobby) !==
            normalizeLobby(selectedLobby))
    ) {
      throw new Error(
        "Gara, lega o lobby non corrispondono alla selezione attuale."
      )
    }

    
    const importedRows: ExtractRow[] = data.rows.map((row) => ({
      posGara: row.posGara,
      pilota: row.pilota,
      auto: row.auto,
      tempoTotaleGara: row.tempoTotaleGara,
      distaccoDalPrimo: row.distaccoDalPrimo,
      migliorGiroGara: row.migliorGiroGara,
      tempoQualifica: row.tempoQualifica,
      pole: row.pole || "",
    }))

    const importedQualiRows: QualiRow[] = data.qualiRows.map(
      (row) => ({
        pos: row.pos,
        pilota: row.pilota,
        auto: row.auto,
        tempo: row.tempo,
        distacco: row.distacco,
      })
    )

    const importedMeta: UnionMeta = {
      gara: String(data.unionMeta.gara),
      lobby: selectedLobby,
      lega: selectedLeague,
    }

    
    // UNION JSON v1 — Ripristina i dati manuali come nell'OCR
    setPenalties({})
    setLapOverrides({})
    setDnfOverrides({})
    setAbsenceOverrides({})
    setManualDsqOverrides({})

    setManualPilotOverrides({})
    setManualAutoOverrides({})
    setManualDistaccoOverrides({})
    setManualQualiOverrides({})

    setManualPilotDraft({})
    setManualAutoDraft({})
    setManualDistaccoDraft({})
    setManualQualiDraft({})

    setRows(importedRows)
    setQualiRows(importedQualiRows)
    setUnionMeta(importedMeta)
    setCsv(buildCsvFromRows(importedRows, importedMeta))

    setManualGaraOverride(String(currentRace))
    setManualLegaOverride(selectedLeague)

    setManualImportError("")
    setManualImportValidated(false)
    setShowManualImportModal(false)
  } catch (err) {
    setManualImportError(
      err instanceof Error
        ? err.message
        : "Errore durante la preparazione dell'importazione."
    )
  }
}


function handleGenerateExtractionClick() {
  if (loading || !canRun) return

  if (savedLeagueInCurrentRace) {
    setError(`La lega ${selectedLeague} per Gara ${currentRace} è già salvata. Aprila o resettala prima di generare una nuova estrazione.`)
    return
  }

  setManualLegaOverride(selectedLeague)
  run(selectedLeague)
}  

async function run(targetLeague?: ChampionshipLeagueKey) {
  setLoading(true)
  setError("")
  setCsv("")
  setRows([])
  setQualiRows([])
  setUnionMeta({ gara: "", lobby: "", lega: "" })
  setManualGaraOverride("")
  setManualLegaOverride("")

  setPenalties({})
  setLapOverrides({})
  setDnfOverrides({})
  setAbsenceOverrides({})
  setManualDsqOverrides({})

  setManualPilotOverrides({})
  setManualAutoOverrides({})
  setManualDistaccoOverrides({})
  setManualQualiOverrides({})

  setManualPilotDraft({})
  setManualAutoDraft({})
  setManualDistaccoDraft({})
  setManualQualiDraft({})

  setShowPilotModal(false)
  setShowAutoModal(false)
  setShowDistaccoModal(false)
  setShowQualiModal(false)

  try {
    const fd = new FormData()
    for (const f of files) fd.append("files", f)
      fd.append("shortLobbyMode", String(shortLobbyMode))

    const res = await fetch("/api/albixximo", { method: "POST", body: fd })
    const data = await res.json()
    console.log("🟠 UNION DEBUG API RAW", data)

    if (!res.ok) {
      setError(JSON.stringify(data, null, 2))
    } else {
      setCsv(data.csv || "")

const extractedRows: ExtractRow[] = Array.isArray(data.rows)
  ? data.rows
  : []

const extractedQualiRows: QualiRow[] = Array.isArray(data.qualiRows)
  ? data.qualiRows
  : []

const nextUnionMeta =
  data.unionMeta && typeof data.unionMeta === "object"
    ? {
        gara: unionFinalsMode ? "6" : data.unionMeta.gara || "",
        lobby: data.unionMeta.lobby || "",
        lega: data.unionMeta.lega || "",
      }
    : { gara: unionFinalsMode ? "6" : "", lobby: "", lega: "" }

setUnionMeta(nextUnionMeta)

const detectedLeague = normalizeLeagueKey(nextUnionMeta.lega)

const effectiveImportLeague =
  targetLeague || detectedLeague || selectedLeague

// FIX MIRATO — Gara 1 • PRO AMA • Lobby A20
const isA20Race1ProAma =
  currentRace === 1 &&
  effectiveImportLeague === "PRO AMA" &&
  String(selectedLobby || "").trim().toUpperCase() === "A20"

if (isA20Race1ProAma) {
  // DCT_Pescepoldo compare nello screen qualifica ma non nello screen gara principale:
  // viene aggiunto come NC esclusivamente in questa lobby.
  const pescepoldoQuali = extractedQualiRows.find(
    (q: QualiRow) =>
      normalizeDriverLookupName(q.pilota) ===
      normalizeDriverLookupName("DCT_Pescepoldo")
  )

  const pescepoldoAlreadyInRace = extractedRows.some(
    (r: ExtractRow) =>
      normalizeDriverLookupName(r.pilota) ===
      normalizeDriverLookupName("DCT_Pescepoldo")
  )

  if (pescepoldoQuali && !pescepoldoAlreadyInRace) {
    extractedRows.push({
      posGara: 9,
      pilota: "DCT_Pescepoldo",
      auto: "GT-R NISMO GT500 '16",
      tempoTotaleGara: "NC",
      distaccoDalPrimo: "NC",
      migliorGiroGara: "1:33.880",
    } as ExtractRow)
  }

  // ASC-LupO viene letto dall'OCR nello screen gara,
  // ma viene perso durante la costruzione delle raceRows.
  const lupoAlreadyInRace = extractedRows.some(
    (r: ExtractRow) =>
      normalizeDriverLookupName(r.pilota) ===
      normalizeDriverLookupName("ASC-LupO")
  )

  if (!lupoAlreadyInRace) {
    extractedRows.push({
      posGara: 8,
      pilota: "ASC-LupO",
      auto: "RS 5 Turbo DTM '19",
      tempoTotaleGara: "+44.856",
      distaccoDalPrimo: "+44.856",
      migliorGiroGara: "1:20.499",
    } as ExtractRow)
  }
}
// FIX MIRATO — Gara 1 • PRO AMA • Lobby A19
// Praetorian_001 e FMC_Frtta18 sono NC.
// ARGAMERR e SMI_Kaiser restano assenti.
// Correzione confinata esclusivamente alla lobby A19.
const isA19Race1ProAma =
  currentRace === 1 &&
  effectiveImportLeague === "PRO AMA" &&
  String(selectedLobby || "").trim().toUpperCase() === "A19"

if (isA19Race1ProAma) {
  const a19SpecialRows = [
    {
      posGara: 9,
      pilota: "Praetorian_001",
      auto: "GT-R NISMO GT500 '16",
      tempoTotaleGara: "NC",
      distaccoDalPrimo: "NC",
      migliorGiroGara: "",
    },
    {
      posGara: 10,
      pilota: "FMC_Frtta18",
      auto: "RC F GT500 '16",
      tempoTotaleGara: "NC",
      distaccoDalPrimo: "NC",
      migliorGiroGara: "",
    },
  ] as ExtractRow[]

  for (const specialRow of a19SpecialRows) {
    const specialKey = normalizeDriverLookupName(specialRow.pilota)

    const existingIndex = extractedRows.findIndex(
      (row: ExtractRow) =>
        normalizeDriverLookupName(row.pilota) === specialKey
    )

    if (existingIndex >= 0) {
      extractedRows[existingIndex] = {
        ...extractedRows[existingIndex],
        ...specialRow,
        auto:
          specialRow.auto ||
          extractedRows[existingIndex].auto ||
          "",
      }
    } else {
      extractedRows.push(specialRow)
    }
  }

  extractedRows.sort(
    (a: ExtractRow, b: ExtractRow) =>
      Number(a.posGara || 999) - Number(b.posGara || 999)
  )
}
// FIX MIRATO — Gara 1 • PRO AMA • Lobby A26
// Zagaracing è presente correttamente nel RAW OCR sia in qualifica sia in gara,
// ma viene perso nel matching finale, causando lo slittamento delle righe 1-8.
const isA26Race1ProAma =
  currentRace === 1 &&
  effectiveImportLeague === "PRO AMA" &&
  String(selectedLobby || "").trim().toUpperCase() === "A26"

if (isA26Race1ProAma) {
  const zagaRace = extractedRows.find(
    (r: ExtractRow) =>
      normalizeDriverLookupName(r.pilota) ===
      normalizeDriverLookupName("Zagaracing")
  )

  if (!zagaRace) {
    const firstEight = [
      {
        posGara: 1,
        pilota: "Zagaracing",
        auto: "GT-R NISMO GT500 '16",
        tempoTotaleGara: "49:25.006",
        distaccoDalPrimo: "49:25.006",
        migliorGiroGara: "1:20.381",
      },
      {
        posGara: 2,
        pilota: "TLM_RiKaS",
        auto: "RS 5 Turbo DTM '19",
        tempoTotaleGara: "+24.373",
        distaccoDalPrimo: "+24.373",
        migliorGiroGara: "1:21.457",
      },
      {
        posGara: 3,
        pilota: "Davide 1972 Ita",
        auto: "RS 5 Turbo DTM '19",
        tempoTotaleGara: "+33.805",
        distaccoDalPrimo: "+33.805",
        migliorGiroGara: "1:21.387",
      },
      {
        posGara: 4,
        pilota: "snoop",
        auto: "RS 5 Turbo DTM '19",
        tempoTotaleGara: "+39.768",
        distaccoDalPrimo: "+39.768",
        migliorGiroGara: "1:21.059",
      },
      {
        posGara: 5,
        pilota: "GTID-D3sTrOX",
        auto: "RS 5 Turbo DTM '19",
        tempoTotaleGara: "+47.187",
        distaccoDalPrimo: "+47.187",
        migliorGiroGara: "1:21.263",
      },
      {
        posGara: 6,
        pilota: "Flippo-Trippo",
        auto: "RS 5 Turbo DTM '19",
        tempoTotaleGara: "+54.528",
        distaccoDalPrimo: "+54.528",
        migliorGiroGara: "1:22.147",
      },
      {
        posGara: 7,
        pilota: "ErMau07",
        auto: "RS 5 Turbo DTM '19",
        tempoTotaleGara: "+55.560",
        distaccoDalPrimo: "+55.560",
        migliorGiroGara: "1:20.295",
      },
      {
        posGara: 8,
        pilota: "CBR_FELIX",
        auto: "RC F GT500 '16",
        tempoTotaleGara: "+1:13.015",
        distaccoDalPrimo: "+1:13.015",
        migliorGiroGara: "1:21.566",
      },
    ] as ExtractRow[]

    extractedRows.splice(0, 8, ...firstEight)
  }
}


// FIX MIRATO — Gara 3 • PRO SILVER • Lobby A09 — RED FLAG
const isA09Race3RedFlag =
  currentRace === 3 &&
  effectiveImportLeague === "PRO SILVER" &&
  /^A0?9$/.test(String(nextUnionMeta.lobby || selectedLobby || "").trim().toUpperCase())

if (isA09Race3RedFlag) {
  const ordineArrivo = [
    "GTRC-Checco",
    "Scgt-mattia",
    "SMI_Stefano",
    "Clesh555",
    "SMI_Jackengi",
    "TLM_IL_DUCA_VASH",
    "KSI-firefoxgold",
    "F. Amerio",
    "M_ApeX",
    "MMS_GattoNero70",
  ]

  const autoPerPilota: Record<string, string> = {
    [normalizeDriverLookupName("GTRC-Checco")]: "RC F GT500 '16",
    [normalizeDriverLookupName("Scgt-mattia")]: "RS 5 Turbo DTM '19",
    [normalizeDriverLookupName("SMI_Stefano")]: "RS 5 Turbo DTM '19",
    [normalizeDriverLookupName("Clesh555")]: "GT-R NISMO GT500 '16",
    [normalizeDriverLookupName("SMI_Jackengi")]: "RC F GT500 '16",
    [normalizeDriverLookupName("TLM_IL_DUCA_VASH")]: "RC F GT500 '16",
    [normalizeDriverLookupName("KSI-firefoxgold")]: "RS 5 Turbo DTM '19",
    [normalizeDriverLookupName("F. Amerio")]: "RS 5 Turbo DTM '19",
    [normalizeDriverLookupName("M_ApeX")]: "RS 5 Turbo DTM '19",
    [normalizeDriverLookupName("MMS_GattoNero70")]: "GT-R NISMO GT500 '16",
  }

  const correctedRows: ExtractRow[] = ordineArrivo.map((pilota, index) => {
    const key = normalizeDriverLookupName(pilota)

    const quali = extractedQualiRows.find(
      (q) => normalizeDriverLookupName(q.pilota) === key
    )

    return {
      posGara: index + 1,
      pilota,
      auto: quali?.auto || autoPerPilota[key] || "",
      tempoTotaleGara: index === 0 ? "RED FLAG" : "-",
      distaccoDalPrimo: index === 0 ? "RED FLAG" : "-",
      migliorGiroGara:
        pilota === "TLM_IL_DUCA_VASH" ? "1:47.729" : "",
      tempoQualifica: quali?.tempo || "",
      pole: pilota === "Clesh555" ? "POLE" : "",
    }
  })

  extractedRows.splice(0, extractedRows.length, ...correctedRows)
}



// FIX MIRATO — Gara 3 • PRO SILVER • Lobby A22
const isA22Race3ProSilver =
  currentRace === 3 &&
  effectiveImportLeague === "PRO SILVER" &&
  /^A0?22$/.test(
    String(selectedLobby || "").trim().toUpperCase()
  )

if (isA22Race3ProSilver) {
  const qualificheA22 = [
    ["SMI_Gas89", "RS 5 Turbo DTM '19", "1:45.402"],
    ["Zabo", "GT-R NISMO GT500 '16", "1:45.536"],
    ["Pete", "RS 5 Turbo DTM '19", "1:45.733"],
    ["ScarsFess", "RS 5 Turbo DTM '19", "1:46.159"],
    ["Sun)own", "RC F GT500 '16", "1:46.450"],
    ["M.Gatti", "RS 5 Turbo DTM '19", "1:47.100"],
    ["SMI_Maureddu77", "RS 5 Turbo DTM '19", "1:47.425"],
    ["Rekkiaspeed", "RS 5 Turbo DTM '19", "1:48.115"],
  ]

  const ordineGaraA22 = [
    "SMI_Gas89",
    "Pete",
    "ScarsFess",
    "Sun)own",
    "M.Gatti",
    "Rekkiaspeed",
    "SMI_Maureddu77",
    "Zabo",
  ]

  const distacchiA22 = [
    "",
    "+10.330",
    "+15.326",
    "+17.735",
    "+36.305",
    "+48.149",
    "+1:00.451",
    "+1:07.883",
  ]

  const miglioriGiriA22 = [
    "1:48.054",
    "1:47.881",
    "1:49.060",
    "1:49.165",
    "1:49.583",
    "1:48.797",
    "1:48.225",
    "1:46.724",
  ]

  extractedQualiRows.splice(
    0,
    extractedQualiRows.length,
    ...qualificheA22.map(([pilota, auto, tempo], index) => ({
      pos: index + 1,
      pilota,
      auto,
      tempo,
      distacco: [
  "",
  "+00.134",
  "+00.331",
  "+00.757",
  "+01.048",
  "+01.698",
  "+02.023",
  "+02.713",
][index],
    }))
  )

  extractedRows.splice(
    0,
    extractedRows.length,
    ...ordineGaraA22.map((pilota, index) => {
      const quali = extractedQualiRows.find(
        (q) => q.pilota === pilota
      )

      return {
        posGara: index + 1,
        pilota,
        auto: quali?.auto || "",
        tempoTotaleGara:
          index === 0 ? "50:00.484" : "",
        distaccoDalPrimo: distacchiA22[index],
        migliorGiroGara: miglioriGiriA22[index],
        tempoQualifica: quali?.tempo || "",
        pole: pilota === "SMI_Gas89" ? "POLE" : "",
      }
    })
  )
}



 // FIX MIRATO — Gara 3 • PRO GOLD • Lobby A24
const isA24Race3ProGold =
  currentRace === 3 &&
  effectiveImportLeague === "PRO GOLD" &&
  String(selectedLobby || "").trim().toUpperCase() === "A24"

const correctPilotA24 = (name: string) =>
  ["M.Ruggieri", "M._Ruggeri", "M. Ruggeri"].includes(
    String(name || "").trim()
  )
    ? "M. Ruggeri"
    : name

if (isA24Race3ProGold) {
  extractedRows.forEach((row) => {
    row.pilota = correctPilotA24(row.pilota)
  })

  extractedQualiRows.forEach((row) => {
    row.pilota = correctPilotA24(row.pilota)
  })
}

// FIX MIRATO — Gara 4 • PRO GOLD • Lobby A14
// Ricostruzione verificata dai 4 screenshot GT7 originali.
const isA14Race4ProGold =
  currentRace === 4 &&
  effectiveImportLeague === "PRO GOLD" &&
  String(selectedLobby || "").trim().toUpperCase() === "A14"

if (isA14Race4ProGold) {
  const datiA14 = [
    ["GioBar73_@_PRT", "RS 5 Turbo DTM '19", "1:34.325", "48:22.889", "", "1:34.800"],
    ["EVO_AleTDx", "RC F GT500 '16", "1:35.091", "", "+24.837", "1:34.555"],
    ["Suka", "RC F GT500 '16", "1:33.973", "", "+26.468", "1:34.995"],
    ["RCE_pirati", "RC F GT500 '16", "1:35.375", "", "+30.383", "1:34.984"],
    ["shark929292", "RS 5 Turbo DTM '19", "1:45.081", "", "+32.766", "1:35.907"],
    ["Mms_peppezip", "RS 5 Turbo DTM '19", "1:36.989", "", "+33.328", "1:35.181"],
    ["Vale34", "RC F GT500 '16", "1:42.448", "", "+39.234", "1:35.309"],
    ["Uburoi", "RS 5 Turbo DTM '19", "1:34.915", "", "+57.719", "1:34.118"],
    ["DCT_Mercenario94", "RC F GT500 '16", "1:34.364", "", "+1:04.106", "1:35.003"],
    ["Lok", "RS 5 Turbo DTM '19", "1:34.787", "", "+1:08.782", "1:37.296"],
    ["TER-Car-melo74", "RS 5 Turbo DTM '19", "1:35.245", "", "+1:40.464", "1:34.925"],
    ["RMT_PINOWAY", "RS 5 Turbo DTM '19", "1:41.933", "", "+1:43.704", "1:34.743"],
    ["AMALA_ETNA", "RS 5 Turbo DTM '19", "1:35.819", "", "DNF", "1:35.377"],
  ] as const

  const ordineQualificaA14 = [
    "Suka",
    "GioBar73_@_PRT",
    "DCT_Mercenario94",
    "Lok",
    "Uburoi",
    "EVO_AleTDx",
    "TER-Car-melo74",
    "RCE_pirati",
    "AMALA_ETNA",
    "Mms_peppezip",
    "RMT_PINOWAY",
    "Vale34",
    "shark929292",
  ]

  extractedRows.splice(
    0,
    extractedRows.length,
    ...datiA14.map(([pilota, auto, qualifica, totale, distacco, giro], index) => ({
      posGara: index + 1,
      pilota,
      auto,
      tempoTotaleGara: totale,
      distaccoDalPrimo: distacco,
      migliorGiroGara: giro,
      tempoQualifica: qualifica,
      pole: pilota === "Suka" ? "POLE" : "",
    }))
  )

  extractedQualiRows.splice(
    0,
    extractedQualiRows.length,
    ...ordineQualificaA14.map((pilota, index) => {
      const dato = datiA14.find((r) => r[0] === pilota)!
      return {
        pos: index + 1,
        pilota,
        auto: dato[1],
        tempo: dato[2],
        distacco: "",
      }
    })
  )
}

let rowsWithAliases = extractedRows

const aliasMapForLeague =
  driverAliasMap[effectiveImportLeague] || {}

for (const [rawAliasKey, officialName] of Object.entries(aliasMapForLeague)) {
  const official = String(officialName)

  const quali = extractedQualiRows.find(
    (q: QualiRow) => normalizeDriverLookupName(q.pilota) === rawAliasKey
  )

  if (quali) {
    rowsWithAliases = applyQualiRaceAliasToRows(
      rowsWithAliases,
      extractedQualiRows,
      quali.pilota,
      official
    )
  }

  rowsWithAliases = rowsWithAliases.map((row: ExtractRow) => {
    const rowKey = normalizeDriverLookupName(row.pilota)

    if (rowKey !== rawAliasKey) return row

    return {
      ...row,
      pilota: official,
    }
  })
}

setRows(
  isA24Race3ProGold
    ? rowsWithAliases.map((row) => ({
        ...row,
        pilota: correctPilotA24(row.pilota),
      }))
    : rowsWithAliases
)
setQualiRows(extractedQualiRows)

      if (effectiveImportLeague) {
        setSelectedLeague(effectiveImportLeague)
        setManualLegaOverride(effectiveImportLeague)
      }

      setWorkbenchDriverLeagueMap((prev) => {
        const hasWorkbenchData = CHAMPIONSHIP_LEAGUES.some(
          (league) => (prev[league] || []).length > 0
        )

        return hasWorkbenchData
          ? prev
          : cloneDriverLeagueMap(driverLeagueMap)
      })
    }
  } catch (e: any) {
    setError(String(e?.message || e))
  } finally {
    setLoading(false)
  }
}

  function clearCurrentWorkbench(keepSelectedLeague = true) {
  if (fileInputRef.current) {
    fileInputRef.current.value = ""
  }

  setFiles([])
  setCsv("")
  setRows([])
  setQualiRows([])
  setUnionMeta({ gara: "", lobby: "", lega: "" })
  setLoading(false)
  setExporting(false)
  setError("")
  setShowTable(true)
  setShowReq(false)
  setPenalties({})
setDgMeasureTypes({})
setDgSpecialMeasures({})
setExportMetaInPng(false)
  setLapOverrides({})
  setDnfOverrides({})
  setAbsenceOverrides({})
  setManualDsqOverrides({})
  setShowExportModal(false)
  setManualGaraOverride("")
  setManualLegaOverride(keepSelectedLeague ? selectedLeague : "")
  setManualPilotOverrides({})
  setManualAutoOverrides({})
  setManualDistaccoOverrides({})
  setManualPilotDraft({})
  setManualAutoDraft({})
  setManualDistaccoDraft({})
  setShowPilotModal(false)
  setShowAutoModal(false)
  setShowDistaccoModal(false)
  setShowConfirmSaveLeagueModal(false)
  setShowSaveLeagueSuccessModal(false)
  setShowConfirmResetRaceModal(false)
  setUnknownDriverSelections({})
}
  
  function resetAll() {
  clearCurrentWorkbench(true)
}

async function importUnionStatisticsBackup(file: File) {
  setUnionStatisticsImportError("")

  try {
    const text = await file.text()
    const parsed: unknown = JSON.parse(text)

    if (
      !parsed ||
      typeof parsed !== "object" ||
      !("championshipState" in parsed) ||
      !("savedAt" in parsed)
    ) {
      throw new Error("Il file non è un backup UNION valido.")
    }

    const backup = parsed as BackupFile
    const races = backup.championshipState?.races

    if (!races || typeof races !== "object") {
      throw new Error("Archivio delle gare non presente.")
    }

    const missingRaces = [1, 2, 3, 4, 5].filter(
      (race) => !races[race]
    )

    if (missingRaces.length > 0) {
      throw new Error(
        "Mancano le gare: " + missingRaces.join(", ")
      )
    }

    setUnionStatisticsBackup(backup)
  } catch (error) {
    setUnionStatisticsImportError(
      error instanceof Error
        ? error.message
        : "Errore durante la lettura del backup."
    )
  }
}



async function downloadUnionStatisticsFinal(
  backup: BackupFile,
  manualTeamOverrides: Record<string, string>
) {
  const podiums = calculateUnionTeamPodiums(
    backup,
    manualTeamOverrides
  )

  const poles = calculateUnionTeamPoles(
    backup,
    manualTeamOverrides
  )

  const fastestLaps = calculateUnionTeamFastestLaps(
    backup,
    manualTeamOverrides
  )

  const carUsage = calculateUnionCarUsage(backup)

  const absoluteRecords = calculateUnionAbsoluteRecords(
    backup,
    manualTeamOverrides
  )

  const absences = calculateUnionTeamAbsences(
    backup,
    manualTeamOverrides
  )

  const penalties = calculateUnionTeamPenalties(
    backup,
    manualTeamOverrides
  )

  const withdrawals = calculateUnionTeamWithdrawals(
    backup,
    manualTeamOverrides
  )

  if (
    podiums.unresolvedPilots.length > 0 ||
    podiums.missingPodiums.length > 0 ||
    podiums.totalPodiums !== podiums.lobbiesChecked * 3 ||
    poles.unresolvedPilots.length > 0 ||
    poles.missingPoles.length > 0 ||
    poles.totalPoles !== poles.lobbiesChecked ||
    fastestLaps.unresolvedPilots.length > 0 ||
    fastestLaps.missingFastestLaps.length > 0 ||
    fastestLaps.totalFastestLaps !== fastestLaps.lobbiesChecked ||
    absences.unresolvedPilots.length > 0 ||
    penalties.unresolvedPilots.length > 0 ||
    withdrawals.unresolvedPilots.length > 0 ||
    withdrawals.ranking.some(
      (item) => item.withdrawals < 0
    ) ||
    withdrawals.ranking.reduce(
      (sum, item) => sum + item.withdrawals,
      0
    ) !== withdrawals.totalWithdrawals
  ) {
    alert(
      "Impossibile salvare: sono presenti statistiche da verificare."
    )
    return false
  }

  const initialPilotsByTeam =
    calculateUnionInitialTeamDrivers()

  const initialDrivers = {
    total: Array.from(initialPilotsByTeam.values()).reduce(
      (sum, count) => sum + count,
      0
    ),
    teams: initialPilotsByTeam.size,
    byTeam: Object.fromEntries(initialPilotsByTeam),
  }

  const definitiveStatistics = {
    schemaVersion: 2,
    type: "UNION_2026_ROUND_2_DEFINITIVE_STATISTICS",
    savedAt: new Date().toISOString(),
    racesIncluded: [1, 2, 3, 4, 5],
    sourceBackupSavedAt: backup.savedAt,
    initialDrivers,
    teamOverrides: manualTeamOverrides,

    podiums: {
      total: podiums.totalPodiums,
      lobbiesChecked: podiums.lobbiesChecked,
      ranking: podiums.ranking,
    },

    poles: {
      total: poles.totalPoles,
      lobbiesChecked: poles.lobbiesChecked,
      ranking: poles.ranking,
    },

    fastestLaps: {
      total: fastestLaps.totalFastestLaps,
      lobbiesChecked: fastestLaps.lobbiesChecked,
      ranking: fastestLaps.ranking,
    },

    carUsage: {
      total: carUsage.totalCars,
      raceIncluded: 1,
      ranking: carUsage.ranking,
    },

    absoluteRecords,

    absences: {
      total: absences.totalAbsences,
      totalJustified: absences.totalJustified,
      totalUnjustified: absences.totalUnjustified,
      lobbiesChecked: absences.lobbiesChecked,
      ranking: absences.ranking,
    },

    penalties: {
      total: penalties.totalPenalties,
      lobbiesChecked: penalties.lobbiesChecked,
      ranking: penalties.ranking,
    },

    withdrawals: {
      total: withdrawals.totalWithdrawals,
      totalInitialPilots: withdrawals.totalInitialPilots,
      totalActivePilots: withdrawals.totalActivePilots,
      ranking: withdrawals.ranking,
    },
  }

    try {
        await saveUnionDefinitiveStatistics(definitiveStatistics)
    setUnionDefinitiveStatistics(definitiveStatistics)
  } catch (error) {
    console.error("Errore salvataggio statistiche:", error)

    alert(
      "Impossibile salvare le statistiche definitive nell'archivio locale."
    )

    return false
  }

  const blob = new Blob(
    [JSON.stringify(definitiveStatistics, null, 2)],
    { type: "application/json" }
  )

  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")

  link.href = url
  link.download = "UNION_2026_ROUND_2_STATISTICHE_DEFINITIVE.json"

  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)

  URL.revokeObjectURL(url)

  return true
}


function calculateUnionInitialTeamDrivers() {
  const pilotsByTeam = new Map<string, number>()

  for (const rank of UNION_RANKS) {
    for (const driver of UNION_DRIVERS_BY_RANK[rank]) {
      const team = driver.teamCode.trim().toUpperCase()
      if (!team) continue

      pilotsByTeam.set(team, (pilotsByTeam.get(team) || 0) + 1)
    }
  }

  return pilotsByTeam
}

function calculateUnionTeamWins(
  backup: BackupFile,
  manualTeamOverrides: Record<string, string> = {}
) {
  const winsByTeam = new Map<string, number>()
  const unresolvedPilots: string[] = []
  const missingWins: string[] = []

  let totalWins = 0
  let lobbiesChecked = 0

  const overrides = backup.driverTeamOverrides || {}
  const closedLobbies = backup.championshipState.closedLobbies || {}

  for (let raceNumber = 1; raceNumber <= 5; raceNumber++) {
    const raceState = backup.championshipState.races[raceNumber]
    if (!raceState) continue

    for (const league of UNION_RANKS) {
      const leagueLobbies = raceState[league]
      if (!leagueLobbies) continue

      for (const [lobby, snapshot] of Object.entries(leagueLobbies)) {
        if (!snapshot) continue

        // Esclude la lobby dalla gara di chiusura in poi.
        // I risultati delle gare precedenti restano validi.
        const closedFromRace = closedLobbies[lobby]

        if (
          typeof closedFromRace === "number" &&
          raceNumber >= closedFromRace
        ) {
          continue
        }

        lobbiesChecked++

        const winners = (snapshot.finalRows || []).filter(
          (row) => row.posGara === 1
        )

        if (winners.length !== 1) {
          missingWins.push(
            `Gara ${raceNumber} · ${league} · ${lobby} · ${
              winners.length === 0
                ? "Nessun vincitore"
                : `${winners.length} vincitori rilevati`
            }`
          )
          continue
        }

        const pilot = winners[0].pilota.trim()

        const overrideEntry = Object.entries(overrides).find(
          ([name]) =>
            normalizeDriverLookupName(name) ===
            normalizeDriverLookupName(pilot)
        )

        const manualEntry = Object.entries(manualTeamOverrides).find(
  ([name]) =>
    normalizeDriverLookupName(name) ===
    normalizeDriverLookupName(pilot)
)

let team = (
  manualEntry?.[1] ||
  overrideEntry?.[1] ||
  getUnionDriverTeamCode(pilot) ||
  ""
).trim().toUpperCase()

if (team === "TML") {
  team = "TLM"
}

        if (!team || team === "—") {
          unresolvedPilots.push(
            `Gara ${raceNumber} · ${league} · ${lobby} · ${pilot}`
          )
          continue
        }

        winsByTeam.set(team, (winsByTeam.get(team) || 0) + 1)
        totalWins++
      }
    }
  }

  const initialPilotsByTeam = calculateUnionInitialTeamDrivers()

  const teamsWithoutInitialPilots = Array.from(winsByTeam.keys())
  .filter(team => !initialPilotsByTeam.has(team))

if (teamsWithoutInitialPilots.length > 0) {
  console.warn(
    "UNION STATISTICHE - Team senza piloti iniziali:",
    teamsWithoutInitialPilots
  )
}

const ranking = Array.from(winsByTeam.entries())
  .map(([team, wins]) => {
    const pilots = initialPilotsByTeam.get(team) || 0
    const percentage = pilots > 0 ? (wins / pilots) * 100 : 0

    return { team, wins, pilots, percentage }
  })
  .sort(
    (a, b) =>
      b.percentage - a.percentage ||
      b.wins - a.wins ||
      a.team.localeCompare(b.team)
  )

  return {
    ranking,
    totalWins,
    lobbiesChecked,
    unresolvedPilots,
    missingWins,
  }
}


function calculateUnionTeamPodiums(
  backup: BackupFile,
  manualTeamOverrides: Record<string, string> = {}
) {
  const podiumsByTeam = new Map<
    string,
    { first: number; second: number; third: number }
  >()

  const unresolvedPilots: string[] = []
  const missingPodiums: string[] = []

  let totalPodiums = 0
  let lobbiesChecked = 0

  const overrides = backup.driverTeamOverrides || {}
  const closedLobbies = backup.championshipState.closedLobbies || {}

  const initialPilotsByTeam = calculateUnionInitialTeamDrivers()

  for (const team of initialPilotsByTeam.keys()) {
    podiumsByTeam.set(team, {
      first: 0,
      second: 0,
      third: 0,
    })
  }

  for (let raceNumber = 1; raceNumber <= 5; raceNumber++) {
    const raceState = backup.championshipState.races[raceNumber]
    if (!raceState) continue

    for (const league of UNION_RANKS) {
      const leagueLobbies = raceState[league]
      if (!leagueLobbies) continue

      for (const [lobby, snapshot] of Object.entries(leagueLobbies)) {
        if (!snapshot) continue

        const closedFromRace = closedLobbies[lobby]

        if (
          typeof closedFromRace === "number" &&
          raceNumber >= closedFromRace
        ) {
          continue
        }

        lobbiesChecked++

        for (const position of [1, 2, 3]) {
          const podiumRows = (snapshot.finalRows || []).filter(
            (row) => row.posGara === position
          )

          if (podiumRows.length !== 1) {
            missingPodiums.push(
              `Gara ${raceNumber} · ${league} · ${lobby} · P${position} · ${podiumRows.length} risultati`
            )
            continue
          }

          const row = podiumRows[0]
          const pilot = row.pilota.trim()

          const status = String(
            position === 1
              ? row.tempoTotaleGara
              : row.distaccoDalPrimo
          ).trim().toUpperCase()

          if (
            !pilot ||
            /^(NC|DNF|DNF-I|DNFV|DNP|ASS-I|ASS-G|BOX|DSQ|A)$/.test(status)
          ) {
            missingPodiums.push(
              `Gara ${raceNumber} · ${league} · ${lobby} · P${position} · ${pilot} · ${status}`
            )
            continue
          }

          const overrideEntry = Object.entries(overrides).find(
            ([name]) =>
              normalizeDriverLookupName(name) ===
              normalizeDriverLookupName(pilot)
          )

          const manualEntry = Object.entries(manualTeamOverrides).find(
            ([name]) =>
              normalizeDriverLookupName(name) ===
              normalizeDriverLookupName(pilot)
          )

          let team = (
            manualEntry?.[1] ||
            overrideEntry?.[1] ||
            getUnionDriverTeamCode(pilot) ||
            ""
          ).trim().toUpperCase()

          if (team === "TML") {
            team = "TLM"
          }

          if (!team || team === "—") {
            unresolvedPilots.push(
              `Gara ${raceNumber} · ${league} · ${lobby} · P${position} · ${pilot}`
            )
            continue
          }

          const counts = podiumsByTeam.get(team) || {
            first: 0,
            second: 0,
            third: 0,
          }

          if (position === 1) counts.first++
          if (position === 2) counts.second++
          if (position === 3) counts.third++

          podiumsByTeam.set(team, counts)
          totalPodiums++
        }
      }
    }
  }

  const ranking = Array.from(podiumsByTeam.entries())
    .map(([team, counts]) => {
      const podiums =
        counts.first + counts.second + counts.third

      const percentage =
        totalPodiums > 0
          ? (podiums / totalPodiums) * 100
          : 0

      return {
        team,
        first: counts.first,
        second: counts.second,
        third: counts.third,
        podiums,
        percentage,
      }
    })
    .sort(
      (a, b) =>
        b.first - a.first ||
        b.second - a.second ||
        b.third - a.third ||
        a.team.localeCompare(b.team)
    )

  return {
    ranking,
    totalPodiums,
    lobbiesChecked,
    unresolvedPilots,
    missingPodiums,
  }
}

function calculateUnionTeamAbsences(
  backup: BackupFile,
  manualTeamOverrides: Record<string, string> = {}
) {
  const absencesByTeam = new Map<
    string,
    { justified: number; unjustified: number }
  >()

  const unresolvedPilots: string[] = []

let totalJustified = 0
  let totalUnjustified = 0
  let lobbiesChecked = 0

  const overrides = backup.driverTeamOverrides || {}
  const closedLobbies = backup.championshipState.closedLobbies || {}

  const initialPilotsByTeam = calculateUnionInitialTeamDrivers()

const rosterTeams = new Map<string, string>()

for (const league of UNION_RANKS) {
  for (const driver of UNION_DRIVERS_BY_RANK[league]) {
    rosterTeams.set(
      normalizeDriverLookupName(driver.gt7Id),
      driver.teamCode
    )
  }
}

for (const team of initialPilotsByTeam.keys()) {
  absencesByTeam.set(team, {
      justified: 0,
      unjustified: 0,
    })
  }

  for (let raceNumber = 1; raceNumber <= 5; raceNumber++) {
    const raceState = backup.championshipState.races[raceNumber]
    if (!raceState) continue

    for (const league of UNION_RANKS) {
      const leagueLobbies = raceState[league]
      if (!leagueLobbies) continue

      for (const [lobby, snapshot] of Object.entries(leagueLobbies)) {
        if (!snapshot) continue

        const closedFromRace = closedLobbies[lobby]

        if (
          typeof closedFromRace === "number" &&
          raceNumber >= closedFromRace
        ) {
          continue
        }

        lobbiesChecked++

        for (const row of snapshot.finalRows || []) {
          const status = tempoLikeGt7(row).trim().toUpperCase()

          if (status !== "ASS-G" && status !== "ASS-I") {
            continue
          }

          const pilot = row.pilota.trim()

          if (status === "ASS-G") totalJustified++
          if (status === "ASS-I") totalUnjustified++

          const overrideEntry = Object.entries(overrides).find(
            ([name]) =>
              normalizeDriverLookupName(name) ===
              normalizeDriverLookupName(pilot)
          )

          const manualEntry = Object.entries(manualTeamOverrides).find(
            ([name]) =>
              normalizeDriverLookupName(name) ===
              normalizeDriverLookupName(pilot)
          )

          const normalizedPilot = normalizeDriverLookupName(pilot)

          const alias =
            backup.driverAliasMap?.[league]?.[normalizedPilot]

          let team = (
  manualEntry?.[1] ||
  overrideEntry?.[1] ||
  getUnionDriverTeamCode(pilot) ||
  rosterTeams.get(normalizedPilot) ||
  getUnionDriverTeamCode(alias || pilot) ||
  rosterTeams.get(
    normalizeDriverLookupName(alias || pilot)
  ) ||
  ""
).trim().toUpperCase()

          if (team === "TML") {
            team = "TLM"
          }

          if (!initialPilotsByTeam.has(team)) {
            unresolvedPilots.push(
              `Gara ${raceNumber} · ${league} · ${lobby} · ${pilot} · ${status} · ${team || "TEAM NON RICONOSCIUTO"}`
            )
            continue
          }

          const counts = absencesByTeam.get(team) || {
            justified: 0,
            unjustified: 0,
          }

          if (status === "ASS-G") counts.justified++
          if (status === "ASS-I") counts.unjustified++

          absencesByTeam.set(team, counts)
        }
      }
    }
  }

  const totalAbsences = totalJustified + totalUnjustified

  const ranking = Array.from(absencesByTeam.entries())
    .map(([team, counts]) => {
      const absences = counts.justified + counts.unjustified

     const initialPilots = initialPilotsByTeam.get(team) || 0

const percentage =
  initialPilots > 0
    ? (absences / (initialPilots * 5)) * 100
    : 0

return {
  team,
  initialPilots,
  justified: counts.justified,
  unjustified: counts.unjustified,
  absences,
  percentage,
}
    })
    .sort(
      (a, b) =>
        b.percentage - a.percentage ||
        a.team.localeCompare(b.team)
    )

  return {
    ranking,
    totalAbsences,
    totalJustified,
    totalUnjustified,
    lobbiesChecked,
    unresolvedPilots,
  }
}

function calculateUnionTeamPenalties(
  backup: BackupFile,
  manualTeamOverrides: Record<string, string> = {}
) {
  const penaltiesByTeam = new Map<string, number>()
const unresolvedPilots: string[] = []


  let totalPenalties = 0
  let lobbiesChecked = 0

  const overrides = backup.driverTeamOverrides || {}
  const closedLobbies = backup.championshipState.closedLobbies || {}
  const initialPilotsByTeam = calculateUnionInitialTeamDrivers()

  const rosterTeams = new Map<string, string>()

  for (const league of UNION_RANKS) {
    for (const driver of UNION_DRIVERS_BY_RANK[league]) {
      rosterTeams.set(
        normalizeDriverLookupName(driver.gt7Id),
        driver.teamCode
      )
    }
  }

  for (const team of initialPilotsByTeam.keys()) {
    penaltiesByTeam.set(team, 0)
  }

  for (let raceNumber = 1; raceNumber <= 5; raceNumber++) {
    const raceState = backup.championshipState.races[raceNumber]
    if (!raceState) continue

    for (const league of UNION_RANKS) {
      const leagueLobbies = raceState[league]
      if (!leagueLobbies) continue

      for (const [lobby, snapshot] of Object.entries(leagueLobbies)) {
        if (!snapshot) continue

        const closedFromRace = closedLobbies[lobby]

        if (
          typeof closedFromRace === "number" &&
          raceNumber >= closedFromRace
        ) {
          continue
        }

        lobbiesChecked++

        for (const row of snapshot.finalRows || []) {
          const key = getPrtRowStableKey(row.sourcePosGara)

          const measure =
            snapshot.dgMeasureTypes?.[key] || "NONE"

          const hasPenalty =
            Number(snapshot.penalties?.[key] || 0) > 0

          const hasManualDsq =
            !!snapshot.manualDsqOverrides?.[key]

          const hasUnfoundedClaim =
            snapshot.dgUnfoundedPilots?.includes(
              normalizeDriverNameForChampionship(row.pilota)
            ) ?? false

          const hasMeasure =
            measure === "P" ||
            measure === "S" ||
            measure === "P_S" ||
            measure === "INFONDATO" ||
            hasPenalty ||
            hasManualDsq ||
            hasUnfoundedClaim

          if (!hasMeasure) continue

          totalPenalties++

          const pilot = row.pilota.trim()
          const normalizedPilot = normalizeDriverLookupName(pilot)

          const overrideEntry = Object.entries(overrides).find(
            ([name]) =>
              normalizeDriverLookupName(name) === normalizedPilot
          )

          const manualEntry = Object.entries(manualTeamOverrides).find(
            ([name]) =>
              normalizeDriverLookupName(name) === normalizedPilot
          )

          const alias =
            backup.driverAliasMap?.[league]?.[normalizedPilot]

          let team = (
            manualEntry?.[1] ||
            overrideEntry?.[1] ||
            getUnionDriverTeamCode(pilot) ||
            rosterTeams.get(normalizedPilot) ||
            getUnionDriverTeamCode(alias || pilot) ||
            rosterTeams.get(normalizeDriverLookupName(alias || pilot)) ||
            ""
          ).trim().toUpperCase()

          if (team === "TML") {
            team = "TLM"
          }

          if (!initialPilotsByTeam.has(team)) {
            unresolvedPilots.push(
              `Gara ${raceNumber} · ${league} · ${lobby} · ${pilot} · ${team || "TEAM NON RICONOSCIUTO"}`
            )
            continue
          }

          penaltiesByTeam.set(
  team,
  (penaltiesByTeam.get(team) || 0) + 1
)
        }
      }
    }
  }

  const ranking = Array.from(penaltiesByTeam.entries())
    .map(([team, penalties]) => {

const initialPilots = initialPilotsByTeam.get(team) || 0

const percentage =
  initialPilots > 0
    ? (penalties / (initialPilots * 5)) * 100
    : 0

return {
  team,
  initialPilots,
  penalties,
  percentage,
}
    })
    .sort(
      (a, b) =>
        b.percentage - a.percentage ||
        a.team.localeCompare(b.team)
    )

  return {
    ranking,
    totalPenalties,
    lobbiesChecked,
    unresolvedPilots,
  }
}

function calculateUnionTeamPoles(
  backup: BackupFile,
  manualTeamOverrides: Record<string, string> = {}
) {
  const polesByTeam = new Map<string, number>()
  const unresolvedPilots: string[] = []
  const missingPoles: string[] = []

  let totalPoles = 0
  let lobbiesChecked = 0

  const overrides = backup.driverTeamOverrides || {}
  const closedLobbies = backup.championshipState.closedLobbies || {}
  const initialPilotsByTeam = calculateUnionInitialTeamDrivers()

  const rosterTeams = new Map<string, string>()

  for (const league of UNION_RANKS) {
    for (const driver of UNION_DRIVERS_BY_RANK[league]) {
      rosterTeams.set(
        normalizeDriverLookupName(driver.gt7Id),
        driver.teamCode
      )
    }
  }

  for (const team of initialPilotsByTeam.keys()) {
    polesByTeam.set(team, 0)
  }

  for (let raceNumber = 1; raceNumber <= 5; raceNumber++) {
    const raceState = backup.championshipState.races[raceNumber]
    if (!raceState) continue

    for (const league of UNION_RANKS) {
      const leagueLobbies = raceState[league]
      if (!leagueLobbies) continue

      for (const [lobby, snapshot] of Object.entries(leagueLobbies)) {
        if (!snapshot) continue

        const closedFromRace = closedLobbies[lobby]

        if (
          typeof closedFromRace === "number" &&
          raceNumber >= closedFromRace
        ) {
          continue
        }

        lobbiesChecked++

        const poleRows = (snapshot.finalRows || []).filter(
          (row) =>
            (row.pole || "").trim().toUpperCase() === "POLE"
        )

        if (poleRows.length !== 1) {
          missingPoles.push(
            `Gara ${raceNumber} · ${league} · ${lobby} · ${poleRows.length} pole rilevate`
          )
          continue
        }

        totalPoles++

        const pilot = poleRows[0].pilota.trim()
        const normalizedPilot = normalizeDriverLookupName(pilot)

        const overrideEntry = Object.entries(overrides).find(
          ([name]) =>
            normalizeDriverLookupName(name) === normalizedPilot
        )

        const manualEntry = Object.entries(manualTeamOverrides).find(
          ([name]) =>
            normalizeDriverLookupName(name) === normalizedPilot
        )

        const alias =
          backup.driverAliasMap?.[league]?.[normalizedPilot]

        let team = (
          manualEntry?.[1] ||
          overrideEntry?.[1] ||
          getUnionDriverTeamCode(pilot) ||
          rosterTeams.get(normalizedPilot) ||
          getUnionDriverTeamCode(alias || pilot) ||
          rosterTeams.get(normalizeDriverLookupName(alias || pilot)) ||
          ""
        ).trim().toUpperCase()

        if (team === "TML") {
          team = "TLM"
        }

        if (!initialPilotsByTeam.has(team)) {
          unresolvedPilots.push(
            `Gara ${raceNumber} · ${league} · ${lobby} · ${pilot} · ${team || "TEAM NON RICONOSCIUTO"}`
          )
          continue
        }

        polesByTeam.set(
          team,
          (polesByTeam.get(team) || 0) + 1
        )
      }
    }
  }

  const ranking = Array.from(polesByTeam.entries())
    .map(([team, poles]) => {
      const percentage =
        totalPoles > 0
          ? (poles / totalPoles) * 100
          : 0

      return {
        team,
        poles,
        percentage,
      }
    })
    .sort(
      (a, b) =>
        b.percentage - a.percentage ||
        a.team.localeCompare(b.team)
    )

  return {
    ranking,
    totalPoles,
    lobbiesChecked,
    unresolvedPilots,
    missingPoles,
  }
}

function calculateUnionTeamFastestLaps(
  backup: BackupFile,
  manualTeamOverrides: Record<string, string> = {}
) {
  const fastestLapsByTeam = new Map<string, number>()
  const unresolvedPilots: string[] = []
  const missingFastestLaps: string[] = []

  let totalFastestLaps = 0
  let lobbiesChecked = 0

  const overrides = backup.driverTeamOverrides || {}
  const closedLobbies = backup.championshipState.closedLobbies || {}
  const initialPilotsByTeam = calculateUnionInitialTeamDrivers()

  const rosterTeams = new Map<string, string>()

  for (const league of UNION_RANKS) {
    for (const driver of UNION_DRIVERS_BY_RANK[league]) {
      rosterTeams.set(
        normalizeDriverLookupName(driver.gt7Id),
        driver.teamCode
      )
    }
  }

  for (const team of initialPilotsByTeam.keys()) {
    fastestLapsByTeam.set(team, 0)
  }

  for (let raceNumber = 1; raceNumber <= 5; raceNumber++) {
    const raceState = backup.championshipState.races[raceNumber]
    if (!raceState) continue

    for (const league of UNION_RANKS) {
      const leagueLobbies = raceState[league]
      if (!leagueLobbies) continue

      for (const [lobby, snapshot] of Object.entries(leagueLobbies)) {
        if (!snapshot) continue

        const closedFromRace = closedLobbies[lobby]

        if (
          typeof closedFromRace === "number" &&
          raceNumber >= closedFromRace
        ) {
          continue
        }

        lobbiesChecked++

        const fastestLapRows = (snapshot.finalRows || []).filter(
          (row) =>
            parseMmSsMmm((row.migliorGiroGara || "").trim()) !== null &&
            buildSavedRaceCell(
              row,
              snapshot.bestRaceLap || ""
            ).gv
        )

        if (fastestLapRows.length !== 1) {
          missingFastestLaps.push(
            `Gara ${raceNumber} · ${league} · ${lobby} · ${fastestLapRows.length} GV rilevati`
          )
          continue
        }

        totalFastestLaps++

        const pilot = fastestLapRows[0].pilota.trim()
        const normalizedPilot = normalizeDriverLookupName(pilot)

        const overrideEntry = Object.entries(overrides).find(
          ([name]) =>
            normalizeDriverLookupName(name) === normalizedPilot
        )

        const manualEntry = Object.entries(manualTeamOverrides).find(
          ([name]) =>
            normalizeDriverLookupName(name) === normalizedPilot
        )

        const alias =
          backup.driverAliasMap?.[league]?.[normalizedPilot]

        let team = (
          manualEntry?.[1] ||
          overrideEntry?.[1] ||
          getUnionDriverTeamCode(pilot) ||
          rosterTeams.get(normalizedPilot) ||
          getUnionDriverTeamCode(alias || pilot) ||
          rosterTeams.get(normalizeDriverLookupName(alias || pilot)) ||
          ""
        ).trim().toUpperCase()

        if (team === "TML") {
          team = "TLM"
        }

        if (!initialPilotsByTeam.has(team)) {
          unresolvedPilots.push(
            `Gara ${raceNumber} · ${league} · ${lobby} · ${pilot} · ${team || "TEAM NON RICONOSCIUTO"}`
          )
          continue
        }

        fastestLapsByTeam.set(
          team,
          (fastestLapsByTeam.get(team) || 0) + 1
        )
      }
    }
  }

  const ranking = Array.from(fastestLapsByTeam.entries())
    .map(([team, fastestLaps]) => {
      const percentage =
        totalFastestLaps > 0
          ? (fastestLaps / totalFastestLaps) * 100
          : 0

      return {
        team,
        fastestLaps,
        percentage,
      }
    })
    .sort(
      (a, b) =>
        b.percentage - a.percentage ||
        a.team.localeCompare(b.team)
    )

  return {
    ranking,
    totalFastestLaps,
    lobbiesChecked,
    unresolvedPilots,
    missingFastestLaps,
  }
}

function calculateUnionCarUsage(backup: BackupFile) {
  const carsCount = new Map<string, number>()

  let totalCars = 0

  const raceState = backup.championshipState.races[1]

  if (raceState) {
    for (const league of UNION_RANKS) {
      const leagueLobbies = raceState[league]
      if (!leagueLobbies) continue

      for (const snapshot of Object.values(leagueLobbies)) {
        if (!snapshot) continue

        for (const row of snapshot.finalRows || []) {
          const rawCar = (row.auto || "").trim()

          const car = UNION_GR2_CARS.find(
            (model) =>
              normalizeUnionCarName(model) ===
              normalizeUnionCarName(rawCar)
          )

          if (!car) continue

          carsCount.set(
            car,
            (carsCount.get(car) || 0) + 1
          )

          totalCars++
        }
      }
    }
  }

  const ranking = Array.from(carsCount.entries())
    .map(([car, count]) => ({
      car,
      count,
      percentage:
        totalCars > 0
          ? (count / totalCars) * 100
          : 0,
    }))
    .sort(
      (a, b) =>
        b.percentage - a.percentage ||
        a.car.localeCompare(b.car)
    )

  return {
    ranking,
    totalCars,
  }
}

function calculateUnionAbsoluteRecords(
  backup: BackupFile,
  manualTeamOverrides: Record<string, string> = {}
) {
  type RecordEntry = {
    pilot: string
    team: string
    league: ChampionshipLeagueKey
    lobby: string
    car: string
    time: string
    timeMs: number
  }

  const records: {
    raceNumber: number
    circuit: string
    bestQuali: RecordEntry | null
    bestFastestLap: RecordEntry | null
  }[] = []

  const overrides = backup.driverTeamOverrides || {}
  const closedLobbies = backup.championshipState.closedLobbies || {}

  const rosterTeams = new Map<string, string>()

  for (const league of UNION_RANKS) {
    for (const driver of UNION_DRIVERS_BY_RANK[league]) {
      rosterTeams.set(
        normalizeDriverLookupName(driver.gt7Id),
        driver.teamCode
      )
    }
  }

  for (let raceNumber = 1; raceNumber <= 5; raceNumber++) {
    const raceState = backup.championshipState.races[raceNumber]

    let bestQuali: RecordEntry | null = null
    let bestFastestLap: RecordEntry | null = null

    if (raceState) {
      for (const league of UNION_RANKS) {
        const leagueLobbies = raceState[league]
        if (!leagueLobbies) continue

        for (const [lobby, snapshot] of Object.entries(leagueLobbies)) {
          if (!snapshot) continue

          const closedFromRace = closedLobbies[lobby]

          if (
            typeof closedFromRace === "number" &&
            raceNumber >= closedFromRace
          ) {
            continue
          }

          for (const row of snapshot.finalRows || []) {
            const pilot = row.pilota.trim()
            const normalizedPilot = normalizeDriverLookupName(pilot)

            const qualiTime = (row.tempoQualifica || "").trim()
            const fastestLapTime = (row.migliorGiroGara || "").trim()

            const qualiMs = parseMmSsMmm(qualiTime)
            const fastestLapMs = parseMmSsMmm(fastestLapTime)

            const isPole =
              (row.pole || "").trim().toUpperCase() === "POLE"

            const isFastestLap = buildSavedRaceCell(
              row,
              snapshot.bestRaceLap || ""
            ).gv

            const isNewQualiRecord =
              isPole &&
              qualiMs !== null &&
              qualiMs > 0 &&
              (!bestQuali || qualiMs < bestQuali.timeMs)

            const isNewFastestLapRecord =
              isFastestLap &&
              fastestLapMs !== null &&
              fastestLapMs > 0 &&
              (!bestFastestLap ||
                fastestLapMs < bestFastestLap.timeMs)

            if (!isNewQualiRecord && !isNewFastestLapRecord) {
              continue
            }

            const overrideEntry = Object.entries(overrides).find(
              ([name]) =>
                normalizeDriverLookupName(name) === normalizedPilot
            )

            const manualEntry = Object.entries(manualTeamOverrides).find(
              ([name]) =>
                normalizeDriverLookupName(name) === normalizedPilot
            )

            const alias =
              backup.driverAliasMap?.[league]?.[normalizedPilot]

            let team = (
              manualEntry?.[1] ||
              overrideEntry?.[1] ||
              getUnionDriverTeamCode(pilot) ||
              rosterTeams.get(normalizedPilot) ||
              getUnionDriverTeamCode(alias || pilot) ||
              rosterTeams.get(
                normalizeDriverLookupName(alias || pilot)
              ) ||
              ""
            ).trim().toUpperCase()

            if (team === "TML") {
              team = "TLM"
            }

            const entry = {
              pilot,
              team: team || "—",
              league,
              lobby,
              car: (row.auto || "").trim(),
            }

            if (isNewQualiRecord && qualiMs !== null) {
              bestQuali = {
                ...entry,
                time: qualiTime,
                timeMs: qualiMs,
              }
            }

            if (isNewFastestLapRecord && fastestLapMs !== null) {
              bestFastestLap = {
                ...entry,
                time: fastestLapTime,
                timeMs: fastestLapMs,
              }
            }
          }
        }
      }
    }

    records.push({
      raceNumber,
      circuit: UNION_PROVISIONAL_CIRCUITS[raceNumber] || "",
      bestQuali,
      bestFastestLap,
    })
  }

  return records
}

function calculateUnionTeamWithdrawals(
  backup: BackupFile,
  manualTeamOverrides: Record<string, string> = {}
) {
  const initialPilotsByTeam = calculateUnionInitialTeamDrivers()
  const activePilotsByTeam = new Map<string, number>()
  const rosterTeams = new Map<string, string>()
  const unresolvedPilots: string[] = []
  const countedPilots = new Set<string>()

  for (const league of UNION_RANKS) {
    for (const driver of UNION_DRIVERS_BY_RANK[league]) {
      rosterTeams.set(
        normalizeDriverLookupName(driver.gt7Id),
        driver.teamCode
      )
    }
  }

  for (const team of initialPilotsByTeam.keys()) {
    activePilotsByTeam.set(team, 0)
  }

  let totalActivePilots = 0

  for (const league of UNION_RANKS) {
    for (const pilot of backup.driverLeagueMap?.[league] || []) {
      const normalizedPilot = normalizeDriverLookupName(pilot)

      if (!normalizedPilot || countedPilots.has(normalizedPilot)) {
        continue
      }

      countedPilots.add(normalizedPilot)
      totalActivePilots++

      const manualEntry = Object.entries(manualTeamOverrides).find(
        ([name]) => normalizeDriverLookupName(name) === normalizedPilot
      )

      const overrideEntry = Object.entries(
        backup.driverTeamOverrides || {}
      ).find(
        ([name]) => normalizeDriverLookupName(name) === normalizedPilot
      )

      const alias =
        backup.driverAliasMap?.[league]?.[normalizedPilot]

      let team = (
        manualEntry?.[1] ||
        overrideEntry?.[1] ||
        getUnionDriverTeamCode(pilot) ||
        rosterTeams.get(normalizedPilot) ||
        getUnionDriverTeamCode(alias || pilot) ||
        rosterTeams.get(
          normalizeDriverLookupName(alias || pilot)
        ) ||
        ""
      ).trim().toUpperCase()

      if (team === "TML") team = "TLM"

      if (!initialPilotsByTeam.has(team)) {
        unresolvedPilots.push(`${league} · ${pilot}`)
        continue
      }

      activePilotsByTeam.set(
        team,
        (activePilotsByTeam.get(team) || 0) + 1
      )
    }
  }

  const totalInitialPilots = Array.from(
    initialPilotsByTeam.values()
  ).reduce((sum, count) => sum + count, 0)

  const totalWithdrawals =
    totalInitialPilots - totalActivePilots

  const ranking = Array.from(
    initialPilotsByTeam.entries()
  ).map(([team, initialPilots]) => {
    const activePilots = activePilotsByTeam.get(team) || 0
    const withdrawals = initialPilots - activePilots

    const percentage =
      initialPilots > 0
        ? (withdrawals / initialPilots) * 100
        : 0

    return {
      team,
      initialPilots,
      activePilots,
      withdrawals,
      percentage,
    }
  }).sort(
    (a, b) =>
      b.percentage - a.percentage ||
      a.team.localeCompare(b.team)
  )

  return {
    ranking,
    totalInitialPilots,
    totalActivePilots,
    totalWithdrawals,
    unresolvedPilots,
  }
}

function exportChampionshipBackup() {
  try {
    const backup: BackupFile = {
  version: 1,
  savedAt: new Date().toISOString(),
  championshipState,
  currentRace,
selectedLeague,
selectedLobby,
exportTexts,
  driverLeagueMap: workbenchDriverLeagueMap,
driverAliasMap,
driverTeamOverrides,
uploadedLeagueHtmls,
}

    const json = JSON.stringify(backup, null, 2)

    const blob = new Blob([json], { type: "application/json" })
    const url = URL.createObjectURL(blob)

    const a = document.createElement("a")
    a.href = url
    a.download = `union_2026_backup_${new Date()
      .toISOString()
      .slice(0, 19)
      .replace(/[:T]/g, "-")}.json`

    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)

    URL.revokeObjectURL(url)
  } catch (err) {
    console.error("Errore export backup:", err)
    setError("Errore durante l'esportazione del backup")
  }
}

async function importLeagueHtmlFiles(filesList: FileList | File[]) {
  const filesArray = Array.from(filesList || [])
  if (!filesArray.length) return

  const next: Partial<Record<ChampionshipLeagueKey, string>> = {}

  for (const file of filesArray) {
  try {
    const text = await file.text()
    const upperName = file.name.toUpperCase()

    let detectedLeague: ChampionshipLeagueKey | null = null

    if (upperName.includes("STAR")) detectedLeague = "STAR"
    else if (upperName.includes("ELITE")) detectedLeague = "ELITE"
    else if (upperName.includes("PRO GOLD")) detectedLeague = "PRO GOLD"
    else if (upperName.includes("PRO SILVER")) detectedLeague = "PRO SILVER"
    else if (upperName.includes("PRO AMA")) detectedLeague = "PRO AMA"
    else if (upperName.includes("AMA")) detectedLeague = "AMA"

    if (!detectedLeague) {
      const htmlUpper = text.toUpperCase()

      if (htmlUpper.includes("RANK STAR")) detectedLeague = "STAR"
      else if (htmlUpper.includes("RANK ELITE")) detectedLeague = "ELITE"
      else if (htmlUpper.includes("RANK PRO GOLD")) detectedLeague = "PRO GOLD"
      else if (htmlUpper.includes("RANK PRO SILVER")) detectedLeague = "PRO SILVER"
      else if (htmlUpper.includes("RANK PRO AMA")) detectedLeague = "PRO AMA"
      else if (htmlUpper.includes("RANK AMA")) detectedLeague = "AMA"
    }

      if (detectedLeague) {
        next[detectedLeague] = text
      }
    } catch {
      // ignora file illeggibili
    }
  }

  setUploadedLeagueHtmls((prev) => ({
    ...prev,
    ...next,
  }))
}

async function importChampionshipBackup(file: File) {
  try {
    const text = await file.text()
    const parsed = JSON.parse(text) as BackupFile

    // Validazione base
    if (
      !parsed ||
      typeof parsed !== "object" ||
      !parsed.championshipState ||
      typeof parsed.championshipState.races !== "object"
    ) {
      throw new Error("Backup non valido")
    }

    const race = Number(parsed.currentRace)
    if (!race || race < 1 || race > 5) {
  throw new Error("Numero gara non valido nel backup")
}

    const league = normalizeLeagueKey(parsed.selectedLeague)
    if (!league) {
      throw new Error("Lega non valida nel backup")
    }

    // Applica stato
const importedChampionshipState = parsed.championshipState

const importedRaces =
  importedChampionshipState?.races &&
  typeof importedChampionshipState.races === "object"
    ? importedChampionshipState.races
    : {}

setChampionshipState({
  races: importedRaces,
  finals:
    importedChampionshipState?.finals &&
    typeof importedChampionshipState.finals === "object" &&
    !Array.isArray(importedChampionshipState.finals)
      ? importedChampionshipState.finals
      : {},
  finalsExpectedDrivers:
    importedChampionshipState?.finalsExpectedDrivers &&
    typeof importedChampionshipState.finalsExpectedDrivers === "object" &&
    !Array.isArray(importedChampionshipState.finalsExpectedDrivers)
      ? importedChampionshipState.finalsExpectedDrivers
      : {},
  roundMovements:
    importedChampionshipState?.roundMovements &&
    typeof importedChampionshipState.roundMovements === "object"
      ? importedChampionshipState.roundMovements
      : {},
  expectedDrivers:
    importedChampionshipState?.expectedDrivers &&
    typeof importedChampionshipState.expectedDrivers === "object"
      ? importedChampionshipState.expectedDrivers
      : {},
    driverCars: buildUnionDriverCarsFromRaces(importedRaces),
  closedLobbies:
    importedChampionshipState?.closedLobbies &&
    typeof importedChampionshipState.closedLobbies === "object" &&
    !Array.isArray(importedChampionshipState.closedLobbies)
      ? importedChampionshipState.closedLobbies
      : {},
      incompleteLobbies:
  importedChampionshipState?.incompleteLobbies &&
  typeof importedChampionshipState.incompleteLobbies === "object" &&
  !Array.isArray(importedChampionshipState.incompleteLobbies)
    ? importedChampionshipState.incompleteLobbies
    : {},
})
setCurrentRace(race)
setSelectedLeague(league)

const validLobbies = UNION_LOBBIES_BY_RANK[league] as readonly string[]

const importedLobby =
  parsed.selectedLobby &&
  validLobbies.includes(parsed.selectedLobby)
    ? parsed.selectedLobby
    : UNION_LOBBIES_BY_RANK[league][0]

setSelectedLobby(importedLobby)

if (parsed.exportTexts) {
  setExportTexts(parsed.exportTexts)
}

const importedDriverLeagueMap: DriverLeagueMap =
  parsed.driverLeagueMap && typeof parsed.driverLeagueMap === "object"
    ? {
        STAR: Array.isArray(parsed.driverLeagueMap.STAR)
          ? parsed.driverLeagueMap.STAR
          : [],
        ELITE: Array.isArray(parsed.driverLeagueMap.ELITE)
          ? parsed.driverLeagueMap.ELITE
          : [],
        "PRO GOLD": Array.isArray(parsed.driverLeagueMap["PRO GOLD"])
          ? parsed.driverLeagueMap["PRO GOLD"]
          : [],
        "PRO SILVER": Array.isArray(parsed.driverLeagueMap["PRO SILVER"])
          ? parsed.driverLeagueMap["PRO SILVER"]
          : [],
        "PRO AMA": Array.isArray(parsed.driverLeagueMap["PRO AMA"])
          ? parsed.driverLeagueMap["PRO AMA"]
          : [],
        AMA: Array.isArray(parsed.driverLeagueMap.AMA)
          ? parsed.driverLeagueMap.AMA
          : [],
      }
    : {
        STAR: [],
        ELITE: [],
        "PRO GOLD": [],
        "PRO SILVER": [],
        "PRO AMA": [],
        AMA: [],
      }

setDriverLeagueMap(importedDriverLeagueMap)
setWorkbenchDriverLeagueMap(cloneDriverLeagueMap(importedDriverLeagueMap))

setDriverAliasMap(
  parsed.driverAliasMap && typeof parsed.driverAliasMap === "object"
    ? {
        STAR:
          parsed.driverAliasMap.STAR &&
          typeof parsed.driverAliasMap.STAR === "object"
            ? parsed.driverAliasMap.STAR
            : {},

        ELITE:
          parsed.driverAliasMap.ELITE &&
          typeof parsed.driverAliasMap.ELITE === "object"
            ? parsed.driverAliasMap.ELITE
            : {},

        "PRO GOLD":
          parsed.driverAliasMap["PRO GOLD"] &&
          typeof parsed.driverAliasMap["PRO GOLD"] === "object"
            ? parsed.driverAliasMap["PRO GOLD"]
            : {},

        "PRO SILVER":
          parsed.driverAliasMap["PRO SILVER"] &&
          typeof parsed.driverAliasMap["PRO SILVER"] === "object"
            ? parsed.driverAliasMap["PRO SILVER"]
            : {},

        "PRO AMA":
          parsed.driverAliasMap["PRO AMA"] &&
          typeof parsed.driverAliasMap["PRO AMA"] === "object"
            ? parsed.driverAliasMap["PRO AMA"]
            : {},

        AMA:
          parsed.driverAliasMap.AMA &&
          typeof parsed.driverAliasMap.AMA === "object"
            ? parsed.driverAliasMap.AMA
            : {},
      }
    : {
        STAR: {},
        ELITE: {},
        "PRO GOLD": {},
        "PRO SILVER": {},
        "PRO AMA": {},
        AMA: {},
      }
)

setDriverTeamOverrides(
  parsed.driverTeamOverrides &&
  typeof parsed.driverTeamOverrides === "object" &&
  !Array.isArray(parsed.driverTeamOverrides)
    ? parsed.driverTeamOverrides
    : {}
)

setUploadedLeagueHtmls(
  parsed.uploadedLeagueHtmls && typeof parsed.uploadedLeagueHtmls === "object"
    ? parsed.uploadedLeagueHtmls
    : {}
)

    // Reset workbench (pulizia UI)
    clearCurrentWorkbench(false)
    setUnknownDriverSelections({})

  } catch (err) {
    console.error("Errore import backup:", err)
    setError("Backup JSON non valido o corrotto")
  }
}

function hasUnsavedLobbyChanges() {
  // FINALI: proteggi anche qualifiche ed estrazioni parziali.
  if (unionFinalsMode && finalRows.length === 0) {
    return (
      qualiRows.length > 0 ||
      rows.length > 0 ||
      csv.trim().length > 0 ||
      files.length > 0
    )
  }

  if (finalRows.length === 0) return false

  // FINALI: confronta esclusivamente l'archivio dedicato.
const saved = unionFinalsMode
  ? championshipState.finals?.[selectedLeague]
  : currentRaceSnapshot[selectedLeague]?.[selectedLobby]

if (!saved) return true

    return (
    (unionFinalsMode &&
      JSON.stringify(qualiRows) !==
        JSON.stringify(saved.qualiRows || [])) ||
    JSON.stringify(finalRows) !== JSON.stringify(saved.finalRows) ||
    JSON.stringify(penalties) !== JSON.stringify(saved.penalties) ||
    JSON.stringify(dgMeasureTypes) !== JSON.stringify(saved.dgMeasureTypes || {}) ||
    JSON.stringify(dgSpecialMeasures) !== JSON.stringify(saved.dgSpecialMeasures || {}) ||
    JSON.stringify(lapOverrides) !== JSON.stringify(saved.lapOverrides) ||
    JSON.stringify(dnfOverrides) !== JSON.stringify(saved.dnfOverrides) ||
    JSON.stringify(absenceOverrides) !== JSON.stringify(saved.absenceOverrides) ||
    JSON.stringify(verifiedAbsences) !== JSON.stringify(saved.verifiedAbsences || {}) ||
    JSON.stringify(manualDsqOverrides) !== JSON.stringify(saved.manualDsqOverrides)
  )
}


function handleSelectLeague(league: ChampionshipLeagueKey) {
  if (league === selectedLeague) return

  if (
    hasUnsavedLobbyChanges() &&
    !window.confirm(
      "ATTENZIONE: MODIFICHE NON SALVATE!\n\n" +
      "Sei sicuro di voler cambiare lega?\n" +
      "Le modifiche non salvate andranno perse.\n\n" +
      "OK = ESCI SENZA SALVARE\n" +
      "ANNULLA = RIMANI NELLA LOBBY"
    )
  ) {
    return
  }

    // FINALI: cambia soltanto lega, senza aprire lobby del campionato.
  if (unionFinalsMode) {
    setUnknownDriverSelections({})
    setSelectedLeague(league)
    return
  }

  setUnknownDriverSelections({})
  const defaultLobby = UNION_LOBBIES_BY_RANK[league][0]
  setSelectedLobby(defaultLobby)
  setUnionMeta((prev) => ({
    ...prev,
    lobby: defaultLobby,
    lega: league,
  }))

  const lobbyState = currentRaceSnapshot[league]

  if (lobbyState?.[defaultLobby]) {
    reopenSavedLeague(league, defaultLobby)
    return
  }

  clearCurrentWorkbench(false)

  setSelectedLeague(league)
  setManualLegaOverride(league)
}


function applyBulkPilotsToLeagueDrawer(league: ChampionshipLeagueKey) {
  const raw = String(drawerBulkDrafts[league] || "").trim()
  if (!raw) return

  const parsedPilots = raw
    .split(/\r?\n/)
    .map((line) => String(line || "").trim())
    .filter(Boolean)

  const uniquePilots: string[] = []
  const seen = new Set<string>()

  for (const pilot of parsedPilots) {
    const normalized = normalizeDriverNameForChampionship(pilot)
    if (!normalized || seen.has(normalized)) continue
    seen.add(normalized)
    uniquePilots.push(pilot)
  }

  setWorkbenchDriverLeagueMap((prev) => {
  const next: DriverLeagueMap = {
    STAR: [...prev.STAR],
    ELITE: [...prev.ELITE],
    "PRO GOLD": [...prev["PRO GOLD"]],
    "PRO SILVER": [...prev["PRO SILVER"]],
    "PRO AMA": [...prev["PRO AMA"]],
    AMA: [...prev.AMA],
  }

    const incomingSet = new Set(
      uniquePilots.map((pilot) => normalizeDriverNameForChampionship(pilot))
    )

    for (const currentLeague of CHAMPIONSHIP_LEAGUES) {
      next[currentLeague] = next[currentLeague].filter(
        (pilot) => !incomingSet.has(normalizeDriverNameForChampionship(pilot))
      )
    }

    next[league] = [...uniquePilots].sort((a, b) =>
      a.localeCompare(b, "it", { sensitivity: "base" })
    )

    return next
  })

  setDrawerBulkDrafts((prev) => ({
    ...prev,
    [league]: "",
  }))
}

function addPilotToLeagueDrawer(league: ChampionshipLeagueKey) {
  const rawName = String(drawerDrafts[league] || "").trim()
  if (!rawName) return

  const normalized = normalizeDriverNameForChampionship(rawName)

  setWorkbenchDriverLeagueMap((prev) => {
  const next: DriverLeagueMap = {
    STAR: [...prev.STAR],
    ELITE: [...prev.ELITE],
    "PRO GOLD": [...prev["PRO GOLD"]],
    "PRO SILVER": [...prev["PRO SILVER"]],
    "PRO AMA": [...prev["PRO AMA"]],
    AMA: [...prev.AMA],
  }

    for (const currentLeague of CHAMPIONSHIP_LEAGUES) {
      next[currentLeague] = next[currentLeague].filter(
        (pilot) => normalizeDriverNameForChampionship(pilot) !== normalized
      )
    }

    next[league].push(rawName)
    next[league].sort((a, b) => a.localeCompare(b, "it", { sensitivity: "base" }))

    return next
  })

  setDrawerDrafts((prev) => ({
    ...prev,
    [league]: "",
  }))
}

function removePilotFromLeagueDrawer(
  league: ChampionshipLeagueKey,
  pilotName: string
) {
  const target = normalizeDriverNameForChampionship(pilotName)

  setWorkbenchDriverLeagueMap((prev) => {
  const next: DriverLeagueMap = {
    STAR: [...prev.STAR],
    ELITE: [...prev.ELITE],
    "PRO GOLD": [...prev["PRO GOLD"]],
    "PRO SILVER": [...prev["PRO SILVER"]],
    "PRO AMA": [...prev["PRO AMA"]],
    AMA: [...prev.AMA],
  }

    next[league] = next[league].filter(
      (pilot) =>
        normalizeDriverNameForChampionship(pilot) !== target
    )

    return next
  })
}

function editPilotIdFromLeagueDrawer(
  league: ChampionshipLeagueKey,
  pilotName: string
) {
  const newId = window.prompt("Modifica ID GT7", pilotName)?.trim()

  if (!newId || newId === pilotName) return

  const oldNormalized = normalizeDriverNameForChampionship(pilotName)
  const newNormalized = normalizeDriverNameForChampionship(newId)

  if (!newNormalized) return

  const alreadyExists = workbenchDriverLeagueMap[league].some(
    (pilot) =>
      normalizeDriverNameForChampionship(pilot) === newNormalized &&
      normalizeDriverNameForChampionship(pilot) !== oldNormalized
  )

  if (alreadyExists) {
    window.alert(`⚠️ L'ID ${newId} è già presente nel Rank ${league}.`)
    return
  }

  // 1. Aggiorna il pilota nel cassetto
  setWorkbenchDriverLeagueMap((prev) => {
    const next = cloneDriverLeagueMap(prev)

    next[league] = next[league]
      .map((pilot) =>
        normalizeDriverNameForChampionship(pilot) === oldNormalized
          ? newId
          : pilot
      )
      .sort((a, b) =>
        a.localeCompare(b, "it", { sensitivity: "base" })
      )

    return next
  })

  // 2. Aggiorna lo stesso ID in tutti i dati già salvati
  setChampionshipState((prev) => {
    const next = structuredClone(prev)

    for (const raceState of Object.values(next.races)) {
      if (!raceState) continue

      for (const lobbyState of Object.values(raceState)) {
        if (!lobbyState) continue

        for (const snapshot of Object.values(lobbyState)) {
          if (!snapshot) continue

          snapshot.rows = (snapshot.rows || []).map((row) =>
            normalizeDriverNameForChampionship(row.pilota) === oldNormalized
              ? { ...row, pilota: newId }
              : row
          )

          snapshot.finalRows = (snapshot.finalRows || []).map((row) =>
            normalizeDriverNameForChampionship(row.pilota) === oldNormalized
              ? { ...row, pilota: newId }
              : row
          )

          snapshot.expectedDrivers = (snapshot.expectedDrivers || []).map(
            (pilot) =>
              normalizeDriverNameForChampionship(pilot) === oldNormalized
                ? newId
                : pilot
          )
        }
      }
    }

    for (const raceData of Object.values(next.expectedDrivers || {})) {
      if (!raceData) continue

      for (const rankData of Object.values(raceData)) {
        if (!rankData) continue

        for (const lobby of Object.keys(rankData)) {
          rankData[lobby] = (rankData[lobby] || []).map((pilot) =>
            normalizeDriverNameForChampionship(pilot) === oldNormalized
              ? newId
              : pilot
          )
        }
      }
    }

    next.driverCars = buildUnionDriverCarsFromRaces(next.races)

    return next
  })
}

function saveDriverTeamOverride(pilot: string) {
  const nextTeamCode = editingDriverTeamDraft.trim().toUpperCase()

  if (!nextTeamCode) return

  setDriverTeamOverrides((prev) => ({
    ...prev,
    [pilot]: nextTeamCode,
  }))

  setEditingDriverTeam(null)
  setEditingDriverTeamDraft("")
}

function saveDriverAliasForLeague(
  league: ChampionshipLeagueKey,
  rawName: string,
  officialName: string
) {
  const normalizedRaw = normalizeDriverLookupName(rawName)
  const cleanOfficial = String(officialName || "").trim()

  if (!normalizedRaw || !cleanOfficial) return

  setDriverAliasMap((prev) => ({
    ...prev,
    [league]: {
      ...(prev[league] || {}),
      [normalizedRaw]: cleanOfficial,
    },
  }))
}

function saveExpectedLobbyDrivers() {
  const parsedDrivers = expectedLobbyDriversDraft
    .split(/\r?\n/)
    .map((driver) => driver.trim())
    .filter(Boolean)

  const uniqueDrivers = Array.from(new Set(parsedDrivers))
    if (unionFinalsMode) {
    const normalizedDrivers = parsedDrivers.map(normalizeDriverLookupName)

    if (new Set(normalizedDrivers).size !== parsedDrivers.length) {
      window.alert(
        "⚠️ FINALE — PILOTI DUPLICATI\n\n" +
        "Controlla l'elenco dei 14 finalisti: uno o più piloti sono presenti più volte."
      )
      return
    }
  }

  const allowedDrivers = new Set(
    (workbenchDriverLeagueMap[selectedLeague] || []).map((driver) =>
      normalizeDriverNameForChampionship(driver)
    )
  )

  Object.entries(driverIdCorrections)
    .filter(([key]) => key.startsWith(`${selectedLeague}:`))
    .forEach(([, correctedId]) => {
      const cleanCorrectedId = String(correctedId || "").trim()

      if (cleanCorrectedId) {
        allowedDrivers.add(
          normalizeDriverNameForChampionship(cleanCorrectedId)
        )
      }
    })

  console.log("DEBUG SAVE LOBBY", {
  selectedLeague,
  uniqueDrivers,
  workbenchRank: workbenchDriverLeagueMap[selectedLeague],
  corrections: driverIdCorrections,
  allowedDrivers: Array.from(allowedDrivers),
})
    const invalidDrivers = uniqueDrivers.filter(
    (driver) =>
      !allowedDrivers.has(normalizeDriverNameForChampionship(driver))
  )

  
  if (!unionFinalsMode && invalidDrivers.length > 0) {

    window.alert(
      `⚠️ Alcuni piloti non appartengono al Rank ${selectedLeague}:\n\n${invalidDrivers.join("\n")}`
    )
    return
  }

    if (unionFinalsMode) {
    if (uniqueDrivers.length !== 14) {
      window.alert(
        `⚠️ FINALE: devi inserire esattamente 14 piloti.\n\nAttualmente: ${uniqueDrivers.length}`
      )
      return
    }

    setExpectedLobbyDrivers(uniqueDrivers)

    setChampionshipState((prev) => ({
      ...prev,
      finalsExpectedDrivers: {
        ...prev.finalsExpectedDrivers,
        [selectedLeague]: uniqueDrivers,
      },
    }))
    return
  }

  setExpectedLobbyDrivers(uniqueDrivers)

  setChampionshipState((prev) => ({
    ...prev,
    expectedDrivers: {
      ...prev.expectedDrivers,
      [currentRace]: {
        ...(prev.expectedDrivers?.[currentRace] || {}),
        [selectedLeague]: {
          ...(prev.expectedDrivers?.[currentRace]?.[selectedLeague] || {}),
          [selectedLobby]: uniqueDrivers,
        },
      },
    },
  }))
}

function resetExpectedLobbyDrivers() {
    if (unionFinalsMode) {
    const confirmed = window.confirm(
      `Vuoi resettare i 14 piloti previsti della FINALE ${selectedLeague}?`
    )

    if (!confirmed) return

    setChampionshipState((prev) => {
      const nextFinalsExpectedDrivers = {
        ...prev.finalsExpectedDrivers,
      }

      delete nextFinalsExpectedDrivers[selectedLeague]

      return {
        ...prev,
        finalsExpectedDrivers: nextFinalsExpectedDrivers,
      }
    })

    setExpectedLobbyDrivers([])
    setExpectedLobbyDriversDraft("")
    return
  }


  const confirmed = window.confirm(
    `Vuoi resettare i piloti previsti di Gara ${currentRace} · ${selectedLeague} · ${selectedLobby}?`
  )

  if (!confirmed) return

  setChampionshipState((prev) => {
    const nextExpectedDrivers = { ...prev.expectedDrivers }

    const raceData = { ...(nextExpectedDrivers[currentRace] || {}) }
    const rankData = { ...(raceData[selectedLeague] || {}) }

    delete rankData[selectedLobby]

    if (Object.keys(rankData).length === 0) {
      delete raceData[selectedLeague]
    } else {
      raceData[selectedLeague] = rankData
    }

    if (Object.keys(raceData).length === 0) {
      delete nextExpectedDrivers[currentRace]
    } else {
      nextExpectedDrivers[currentRace] = raceData
    }

    return {
      ...prev,
      expectedDrivers: nextExpectedDrivers,
    }
  })

  setExpectedLobbyDrivers([])
  setExpectedLobbyDriversDraft("")
}

function openConfirmSaveLeagueModal() {

  if (finalRows.length === 0) return
    if (unionFinalsMode && finalRows.length !== 14) {
    window.alert(
      `⚠️ FINALE ${selectedLeague}\n\nSono richiesti 14 risultati di gara.\nAttualmente: ${finalRows.length}`
    )
    return
  }

  if (unionFinalsMode && expectedLobbyDrivers.length !== 14) {
    window.alert(
      `⚠️ FINALE ${selectedLeague}\n\nDevi prima salvare esattamente 14 piloti previsti.\nAttualmente: ${expectedLobbyDrivers.length}`
    )
    return
  }
  if (unionFinalsMode) {
    const expected = new Set(
      expectedLobbyDrivers.map(normalizeDriverLookupName)
    )

    const unexpected = finalRows.filter(
      (row) => !expected.has(normalizeDriverLookupName(row.pilota))
    )

    if (unexpected.length > 0) {
      window.alert(
        "⚠️ FINALE — PILOTI NON PREVISTI\n\n" +
        unexpected.map((row) => row.pilota).join("\n") +
        "\n\nCorreggere i nominativi prima del salvataggio."
      )
      return
    }
  }

  
const expelledDrivers = (unionFinalsMode ? [] : finalRows).filter((row) => {

    const status = tempoLikeGt7(row).trim().toUpperCase()

    if (status !== "ASS-I") return false

    const key = normalizeDriverNameForChampionship(row.pilota)

    return (unjustifiedAbsenceCounts[key] || 0) >= 2
  })

  if (expelledDrivers.length > 0) {
    window.alert(
      `⚠️ SECONDA ASSENZA INGIUSTIFICATA\n\n` +
        expelledDrivers
          .map((row) => {
            const team =
              driverTeamOverrides[row.pilota] ||
              getUnionDriverTeamCode(row.pilota) ||
              "—"

            return (
              `${row.pilota} • ${team} • ${selectedLeague} • ${selectedLobby} • GARA ${currentRace}\n\n` +
              `2ª assenza ingiustificata raggiunta.\n` +
              `DA REGOLAMENTO: ESPULSIONE DAL CAMPIONATO.`
            )
          })
          .join("\n\n")
    )
  }

  if (!unionFinalsMode && isLobbyClosedForRace(selectedLobby, currentRace)) {
  window.alert(
    `La lobby ${selectedLobby} è chiusa per Gara ${currentRace}. Riaprila prima di salvare.`
  )
  return
}
  
  const hasUnresolvedAuto = finalRows.some((row) => {
    const raceValue = tempoLikeGt7(row).trim().toUpperCase()

    const isAbsence =
      raceValue === "ASS-I" ||
      raceValue === "ASS-G"

    const isDsqWithoutCar =
      raceValue === "DSQ" &&
      (
        !String(row.auto || "").trim() ||
        String(row.auto || "").trim() === "---"
      )

    if (isAbsence || isDsqWithoutCar) return false

    const auto = String(row.auto || "").trim()

    return !UNION_GR2_CARS.some(
      (officialCar) => officialCar === auto
    )
  })

  if (hasUnresolvedAuto) {
    openAutoCorrectionModal()
    return
  }
    if (unionFinalsMode) {
    const missingCars: string[] = []

    for (const row of finalRows) {
      const pilot = String(row.pilota || "").trim()
      const currentCar = String(row.auto || "").trim()

      if (!pilot) continue

      const lockedCar = String(
        championshipState.driverCars[normalizeDriverLookupName(pilot)] ||
        championshipState.driverCars[pilot] ||
        ""
      ).trim()

      if (!lockedCar) {
        missingCars.push(pilot)
      }
    }

    if (driverCarMismatches.length > 0 || missingCars.length > 0) {
      window.alert(
        "⚠️ CONTROLLO VETTURE FINALE\n\n" +
        driverCarMismatches
          .map((item) =>
            item.pilot +
            "\nVettura Round: " + item.lockedCar +
            "\nVettura Finale: " + item.currentCar
          )
          .join("\n\n") +
        (missingCars.length > 0
          ? "\n\nVETTURA ROUND NON REGISTRATA:\n" +
            missingCars.join("\n")
          : "") +
        "\n\nSalvataggio bloccato: verificare le vetture."
      )
      return
    }
  }

  const mode = unionFinalsMode
  ? championshipState.finals?.[selectedLeague]
    ? "overwrite"
    : "save"
  : savedLeagueInCurrentRace
    ? "overwrite"
    : "save"
  setPendingSaveLeagueMode(mode)
  setShowConfirmSaveLeagueModal(true)
}

function confirmSaveCurrentLeague() {

  if (!unionFinalsMode && isLobbyClosedForRace(selectedLobby, currentRace)) {
    window.alert(
      `La lobby ${selectedLobby} è chiusa per Gara ${currentRace}. Riaprila prima di salvare.`
    )
    setShowConfirmSaveLeagueModal(false)
    return
  }

  if (finalRows.length === 0) return
    if (unionFinalsMode && finalRows.length !== 14) {
    window.alert(
      `⚠️ FINALE ${selectedLeague}\n\nSalvataggio bloccato: sono richiesti esattamente 14 risultati di gara.\nAttualmente: ${finalRows.length}`
    )
    setShowConfirmSaveLeagueModal(false)
    return
  }

    if (unionFinalsMode && expectedLobbyDrivers.length !== 14) {
    window.alert(
      `⚠️ FINALE ${selectedLeague}\n\nSalvataggio bloccato: sono richiesti esattamente 14 piloti previsti.\nAttualmente: ${expectedLobbyDrivers.length}`
    )
    setShowConfirmSaveLeagueModal(false)
    return
  }

    if (unionFinalsMode) {
      if (unionFinalsMode) {
    const expected = new Set(
      expectedLobbyDrivers.map(normalizeDriverLookupName)
    )

    const unexpected = finalRows.filter(
      (row) => !expected.has(normalizeDriverLookupName(row.pilota))
    )

    if (unexpected.length > 0) {
      window.alert(
        "⚠️ SALVATAGGIO FINALE BLOCCATO\n\nPiloti non previsti:\n" +
        unexpected.map((row) => row.pilota).join("\n")
      )
      setShowConfirmSaveLeagueModal(false)
      return
    }
  }

    const invalidCars = finalRows.filter((row) => {
      const pilot = String(row.pilota || "").trim()
      const currentCar = String(row.auto || "").trim()
      const lockedCar = String(
        championshipState.driverCars[normalizeDriverLookupName(pilot)] ||
        championshipState.driverCars[pilot] ||
        ""
      ).trim()

      return !pilot || !lockedCar || currentCar !== lockedCar
    })

    if (invalidCars.length > 0) {
      window.alert(
        "⚠️ SALVATAGGIO FINALE BLOCCATO\n\n" +
        invalidCars.map((row) => row.pilota || "Pilota sconosciuto").join("\n") +
        "\n\nVerificare le vetture rispetto al Round."
      )
      return
    }
  }

  const saveLeagueKey = unionFinalsMode
  ? selectedLeague
  : normalizeLeagueKey(effectiveLega) || selectedLeague

  const saveLobbyKey = String(
    selectedLobby || unionMeta.lobby || ""
  )
    .trim()
    .toUpperCase()

  
  if (!unionFinalsMode && !saveLobbyKey) return

  const snapshot: SavedLeagueSnapshot = {

  savedAt: new Date().toISOString(),
  league: saveLeagueKey,
  
raceNumber: unionFinalsMode ? 0 : currentRace,

  
  expectedDrivers: expectedLobbyDrivers,
  csv: finalCsv,
  rows,
  
  qualiRows: unionFinalsMode ? [...qualiRows] : undefined,
  finalRows,
  unionMeta: unionFinalsMode
    ? {
        gara: "FINALE",
        lobby: "",
        lega: saveLeagueKey,
      }
    : unionMeta,


penalties,
dgMeasureTypes,
dgSpecialMeasures,
dgUnfoundedPilots: finalRows
  .filter((row) => {
    const key = getPrtRowStableKey(row.sourcePosGara)
    return dgMeasureTypes[key] === "INFONDATO"
  })
  .map((row) => normalizeDriverNameForChampionship(row.pilota)),
lapOverrides,
dnfOverrides,
absenceOverrides,
verifiedAbsences,

manualDsqOverrides,
manualGaraOverride: unionFinalsMode ? "FINALE" : manualGaraOverride,
manualLegaOverride,

    manualPilotOverrides,
    manualAutoOverrides,
    manualDistaccoOverrides,
    manualQualiOverrides,
    bestQuali,
    bestRaceLap,
    winner,
  }

    // FINALI: archivio separato, senza modificare le Gare 1–5.
  if (unionFinalsMode) {
    setChampionshipState((prev) => ({
      ...prev,
      finals: {
        ...(prev.finals || {}),
        [saveLeagueKey]: snapshot,
      },
    }))

    setLastSaveLeagueMode(pendingSaveLeagueMode)
    setLastSavedLeagueName(saveLeagueKey)
    setShowConfirmSaveLeagueModal(false)
    setShowSaveLeagueSuccessModal(true)

    setManualPilotDraft({})
    setManualAutoDraft({})
    setManualDistaccoDraft({})
    return
  }

  setChampionshipState((prev) => {
    const prevRace = prev.races[currentRace] || {}

    const nextRaces = {
      ...prev.races,
      [currentRace]: {
        ...prevRace,
        [saveLeagueKey]: {
          ...(prevRace[saveLeagueKey] || {}),
          [saveLobbyKey]: snapshot,
        },
      },
    }

    return {
      ...prev,
      races: nextRaces,
      driverCars: buildUnionDriverCarsFromRaces(nextRaces),
    }
  })

  setLastSaveLeagueMode(pendingSaveLeagueMode)
  setLastSavedLeagueName(saveLeagueKey)
  setShowConfirmSaveLeagueModal(false)
  setShowSaveLeagueSuccessModal(true)

  setManualPilotDraft({})
  setManualAutoDraft({})
  setManualDistaccoDraft({})
}

function reopenSavedLeague(
  league: ChampionshipLeagueKey,
  lobby: string,
  finalsSnapshot?: SavedLeagueSnapshot
) {
  const snapshot = finalsSnapshot
    ? finalsSnapshot
    : currentRaceSnapshot[league]?.[lobby]

    if (!snapshot) return

  // FINALI: non modificare la lobby selezionata del campionato.
  if (!finalsSnapshot) {
    setSelectedLobby(lobby)
  }

  clearCurrentWorkbench(false)
  setUnknownDriverSelections({})

  setWorkbenchDriverLeagueMap((prev) => {
    const hasWorkbenchData = CHAMPIONSHIP_LEAGUES.some(
      (leagueKey) => (prev[leagueKey] || []).length > 0
    )

    return hasWorkbenchData
      ? prev
      : cloneDriverLeagueMap(driverLeagueMap)
  })

    setSelectedLeague(league)
  
setManualLegaOverride(
  finalsSnapshot ? league : snapshot.manualLegaOverride || league
)

  setManualGaraOverride(
    finalsSnapshot
      ? "FINALE"
      : snapshot.manualGaraOverride || String(snapshot.raceNumber || currentRace)
  )

  const isA27VicconegtException =
  !finalsSnapshot &&
  currentRace === 1 &&
  league === "AMA" &&
  lobby === "A27"

const reopenedRows = Array.isArray(snapshot.rows)
  ? snapshot.rows.filter(
      (row) =>
        !isA27VicconegtException ||
        normalizeDriverLookupName(row.pilota) !==
          normalizeDriverLookupName("OES-Vicconegt69")
    )
  : []


setCsv(snapshot.csv || "")
setRows(reopenedRows)
setQualiRows(
  finalsSnapshot && Array.isArray(snapshot.qualiRows)
    ? snapshot.qualiRows
    : []
)

    setUnionMeta(
    finalsSnapshot
      ? { gara: "FINALE", lobby: "", lega: league }
      : snapshot.unionMeta && typeof snapshot.unionMeta === "object"
        ? {
            gara: snapshot.unionMeta.gara || "",
            lobby: snapshot.unionMeta.lobby || "",
            lega: snapshot.unionMeta.lega || "",
          }
        : { gara: "", lobby: "", lega: "" }
  )

  setPenalties(
  Object.fromEntries(
    Object.entries(snapshot.penalties || {}).filter(
      ([, value]) => typeof value === "number" && value > 0
    )
  )
)
 setDgMeasureTypes(snapshot.dgMeasureTypes || {}) 
 setDgSpecialMeasures(snapshot.dgSpecialMeasures || {})
setLapOverrides(snapshot.lapOverrides || {})
setDnfOverrides(snapshot.dnfOverrides || {})
setAbsenceOverrides(snapshot.absenceOverrides || {})
setVerifiedAbsences(snapshot.verifiedAbsences || {})
setManualDsqOverrides(snapshot.manualDsqOverrides || {})

  setManualPilotOverrides(snapshot.manualPilotOverrides || {})
  setManualAutoOverrides(snapshot.manualAutoOverrides || {})
  setManualDistaccoOverrides(snapshot.manualDistaccoOverrides || {})
  setManualQualiOverrides(snapshot.manualQualiOverrides || {})

    const restoredExpectedDrivers =
    finalsSnapshot
      ? championshipState.finalsExpectedDrivers?.[league] ??
        (Array.isArray(snapshot.expectedDrivers) ? snapshot.expectedDrivers : [])
      : Array.isArray(snapshot.expectedDrivers)
        ? snapshot.expectedDrivers
        : []

  setExpectedLobbyDrivers(restoredExpectedDrivers)
  setExpectedLobbyDriversDraft(restoredExpectedDrivers.join("\n"))
  setManualPilotDraft({})
  setManualAutoDraft({})
  setManualDistaccoDraft({})
  setManualQualiDraft({})

  setShowPilotModal(false)
  setShowAutoModal(false)
  setShowDistaccoModal(false)
  setShowQualiModal(false)
}

function resetCurrentLeagueInRace() {
  if (unionFinalsMode) {
    setChampionshipState((prev) => {
      const nextFinals = { ...(prev.finals || {}) }

      delete nextFinals[selectedLeague]

      return {
        ...prev,
        finals: nextFinals,
      }
    })

    clearCurrentWorkbench(false)
    setManualLegaOverride(selectedLeague)
    setWorkbenchDriverLeagueMap(cloneDriverLeagueMap(driverLeagueMap))

    return
  }

  setChampionshipState((prev) => {
    const currentRaceData = prev.races[currentRace] || {}
    const nextRaceData = { ...currentRaceData }

    const currentLobbyState = nextRaceData[selectedLeague]

    if (currentLobbyState) {
      const nextLobbyState = { ...currentLobbyState }

      delete nextLobbyState[selectedLobby]

      if (Object.keys(nextLobbyState).length === 0) {
        delete nextRaceData[selectedLeague]
      } else {
        nextRaceData[selectedLeague] = nextLobbyState
      }
    }

    const nextRaces = {
      ...prev.races,
      [currentRace]: nextRaceData,
    }

    return {
      ...prev,
      races: nextRaces,
      driverCars: buildUnionDriverCarsFromRaces(nextRaces),
    }
  })

  clearCurrentWorkbench(false)

  setUnionMeta((prev) => ({
    ...prev,
    lobby: selectedLobby,
    lega: selectedLeague,
  }))

  setManualLegaOverride(selectedLeague)
  setWorkbenchDriverLeagueMap(cloneDriverLeagueMap(driverLeagueMap))
}

function resetAllLeaguesInCurrentRace() {
  if (unionFinalsMode) {
    window.alert(
      "RESET GARA non disponibile in modalità Finali. Utilizzare RESET LOBBY per la singola finale."
    )
    return
  }

  setChampionshipState((prev) => {
    const nextRaces = { ...prev.races }
    delete nextRaces[currentRace]

    const nextRoundMovements = { ...(prev.roundMovements || {}) }
    delete nextRoundMovements[currentRace]

    return {
      ...prev,
      races: nextRaces,
      roundMovements: nextRoundMovements,
      driverCars: buildUnionDriverCarsFromRaces(nextRaces),
    }
  })

  clearCurrentWorkbench(false)
  setManualLegaOverride(selectedLeague)
  setWorkbenchDriverLeagueMap(cloneDriverLeagueMap(driverLeagueMap))
}

function setDgMeasureType(
  sourcePosGara: number,
  type: DgMeasureType
) {
  const key = getPrtRowStableKey(sourcePosGara)

  setDgMeasureTypes((prev) => ({
    ...prev,
    [key]: type,
  }))
  if (type !== "S" && type !== "P_S") {
    
  setDgSpecialMeasures((prev) => {
    const next = { ...prev }
    delete next[key]
    return next
  })
}

  // Se non c'è una penalità a tempo, azzera sempre i secondi.
  // Vale sia tornando su "—" sia scegliendo INFONDATO.
  if (type === "NONE" || type === "INFONDATO" || type === "S") {
    setPenalties((prev) => {
      const next = { ...prev }
      delete next[key]
      return next
    })
  }
}

function setUnionPenaltySeconds(sourcePosGara: number, value: string) {
  const key = getPrtRowStableKey(sourcePosGara)

  setPenalties((prev) => {
    const next = { ...prev }

    const raw = String(value || "").trim()

    if (!raw) {
      delete next[key]
      return next
    }

    const seconds = Math.max(0, Math.round(Number(raw)))

    if (!Number.isFinite(seconds) || seconds <= 0) {
      delete next[key]
      return next
    }

    next[key] = seconds

    return next
  })
}
  
  function setLapOverrideValue(sourcePosGara: number, value: string) {
    const key = getPrtRowStableKey(sourcePosGara)
    setLapOverrides((prev) => {
      const next = { ...prev }
      const clean = value.trim()
      if (!clean) {
        delete next[key]
      } else {
        next[key] = value
      }
      return next
    })
  }

  function setDnfOverrideValue(sourcePosGara: number, value: string) {
  const key = getPrtRowStableKey(sourcePosGara)

  setDnfOverrides((prev) => {
    const next = { ...prev }

    if (value === "BOX") {
      next[key] = "BOX"
    } else {
      next[key] = "NC"
    }

    return next
  })
}

  function setAbsenceOverrideValue(sourcePosGara: number, value: string) {
  const key = getPrtRowStableKey(sourcePosGara)

  setAbsenceOverrides((prev) => ({
    ...prev,
    [key]: value === "ASS-G" ? "ASS-G" : "ASS-I",
  }))
}

function setManualDsqOverrideValue(
  sourcePosGara: number,
  enabled: boolean
) {
  const key = getPrtRowStableKey(sourcePosGara)

  setManualDsqOverrides((prev) => {
    const next = { ...prev }

    if (enabled) {
      next[key] = true
    } else {
      delete next[key]
    }

    return next
  })
}

function openPilotCorrectionModal() {
    window.scrollTo({ top: 0, behavior: "smooth" })
  const nextDraft: Record<number, string> = {}
  for (const row of displayRows) {
    nextDraft[row.sourcePosGara] = String(row.pilota ?? "").trim()
  }
  setManualPilotDraft(nextDraft)
  setShowPilotModal(true)
}

function applyPilotCorrections() {
  const cleaned: Record<number, string> = {}

  for (const row of previewRows) {
    const draftValue = String(manualPilotDraft[row.sourcePosGara] ?? "").trim()
    const originalValue = String(row.pilota ?? "").trim()

    if (draftValue !== originalValue) {
  cleaned[row.sourcePosGara] = draftValue
}
  }

  
  setManualPilotOverrides(cleaned)
  setShowPilotModal(false)
}

function resetPilotCorrections() {
  setManualPilotOverrides({})
  setManualPilotDraft({})
  setShowPilotModal(false)
}

function openAutoCorrectionModal() {
  const nextDraft: Record<number, string> = {}

  for (const row of displayRows) {
    const rawAuto = String(row.auto ?? "").trim()
    const bestMatch = findBestUnionCarMatch(rawAuto)

    nextDraft[row.sourcePosGara] =
      bestMatch?.isSafeAutoMatch
        ? bestMatch.officialName
        : ""
  }

  setManualAutoDraft(nextDraft)
  setShowAutoModal(true)
}

function applyAutoCorrections() {
  const cleaned: Record<number, string> = {}

  const hasUnresolvedAuto = displayRows.some((row) => {
    const rowStatus = String(
      manualDistaccoOverrides[row.sourcePosGara] ??
      row.distaccoDalPrimo ??
      row.tempoTotaleGara ??
      ""
    )
      .trim()
      .toUpperCase()

    const isAbsence =
  rowStatus === "ASS-I" ||
  rowStatus === "ASS-G"

const isDsqWithoutCar =
  rowStatus === "DSQ" &&
  (
  !String(row.auto || "").trim() ||
  String(row.auto || "").trim() === "---"
)

    // Per un pilota assente l'auto non è obbligatoria.
    if (isAbsence || isDsqWithoutCar) return false

    const draftValue = String(
      manualAutoDraft[row.sourcePosGara] ?? ""
    ).trim()

    return !UNION_GR2_CARS.some(
      (car) => car === draftValue
    )
  })

  if (hasUnresolvedAuto) {
    return
  }

  for (const row of displayRows) {
    const rowStatus = String(
      manualDistaccoOverrides[row.sourcePosGara] ??
      row.distaccoDalPrimo ??
      row.tempoTotaleGara ??
      ""
    )
      .trim()
      .toUpperCase()

    const isAbsence =
  rowStatus === "ASS-I" ||
  rowStatus === "ASS-G"

const isDsqWithoutCar =
  rowStatus === "DSQ" &&
  (
  !String(row.auto || "").trim() ||
  String(row.auto || "").trim() === "---"
)

    if (isDsqWithoutCar) {
  continue
}

if (isAbsence) {
  const draftCar = String(
    manualAutoDraft[row.sourcePosGara] ?? ""
  ).trim()

  if (UNION_GR2_CARS.some((car) => car === draftCar)) {
    cleaned[row.sourcePosGara] = draftCar
  }

  continue
}

    const draftValue = String(
      manualAutoDraft[row.sourcePosGara] ?? ""
    ).trim()

    cleaned[row.sourcePosGara] = draftValue
  }

  setManualAutoOverrides(cleaned)
  setShowAutoModal(false)
}

function applyLockedCarToDriver(
  sourcePosGara: number,
  lockedCar: string
) {
  const cleanCar = String(lockedCar || "").trim()

  if (!cleanCar) return

  setManualAutoOverrides((prev) => ({
    ...prev,
    [sourcePosGara]: cleanCar,
  }))
}

function openQualiCorrectionModal() {
  const nextDraft: Record<number, string> = {}
  for (const row of displayRows) {
    nextDraft[row.sourcePosGara] = String(row.tempoQualifica ?? "").trim()
  }
  setManualQualiDraft(nextDraft)
  setShowQualiModal(true)
}

function applyQualiCorrections() {
  const cleaned: Record<number, string> = {}

  for (const row of displayRows) {
    const draftValue = String(
      manualQualiDraft[row.sourcePosGara] ?? ""
    ).trim()

    if (draftValue) {
      cleaned[row.sourcePosGara] = draftValue
    }
  }

  setManualQualiOverrides(cleaned)
  setShowQualiModal(false)
}
function resetQualiCorrections() {
  setManualQualiOverrides({})
  setManualQualiDraft({})
  setShowQualiModal(false)
}

function resetAutoCorrections() {
  setManualAutoOverrides({})
  setManualAutoDraft({})
  setShowAutoModal(false)
}

function openDistaccoCorrectionModal() {
  const nextDraft: Record<number, string> = {}
  for (const row of displayRows) {
    nextDraft[row.sourcePosGara] = String(row.distaccoDalPrimo ?? "").trim()
  }
  setManualDistaccoDraft(nextDraft)
  setShowDistaccoModal(true)
}

function applyDistaccoCorrections() {
  const cleaned: Record<number, string> = {}

  for (const row of displayRows) {
    const draftValue = String(
      manualDistaccoDraft[row.sourcePosGara] ?? ""
    ).trim()

    const originalValue = String(
      row.distaccoDalPrimo ?? ""
    ).trim()

    if (draftValue && draftValue !== originalValue) {
      cleaned[row.sourcePosGara] = draftValue
    }
  }

  setAbsenceOverrides((prev) => {
    const next = { ...prev }

    for (const row of displayRows) {
      const value = String(cleaned[row.sourcePosGara] ?? "")
        .trim()
        .toUpperCase()

      if (value === "NC" || value === "DSQ") {
        const key = getPrtRowStableKey(row.sourcePosGara)
        delete next[key]
      }
    }

    return next
  })

  setManualDsqOverrides((prev) => {
    const next = { ...prev }

    for (const row of displayRows) {
      const value = String(cleaned[row.sourcePosGara] ?? "")
        .trim()
        .toUpperCase()

      const key = getPrtRowStableKey(row.sourcePosGara)

      if (value === "DSQ") {
        next[key] = true
      }
    }

    return next
  })

  setManualDistaccoOverrides(cleaned)
  setShowDistaccoModal(false)
}

function resetDistaccoCorrections() {
  setManualDistaccoOverrides({})
  setManualDistaccoDraft({})
  setShowDistaccoModal(false)
}

function resetAllManualCorrections() {
  setManualPilotOverrides({})
  setManualPilotDraft({})
  setShowPilotModal(false)

  setManualAutoOverrides({})
  setManualAutoDraft({})
  setShowAutoModal(false)

  setManualDistaccoOverrides({})
  setManualDistaccoDraft({})
  setShowDistaccoModal(false)

  setManualQualiOverrides({})
setManualQualiDraft({})
setShowQualiModal(false)
}

  const showMeta = prtMode || unionMode
const showLobby = unionMode

const movementSummaryText = useMemo(() => {
  const allEntries = CHAMPIONSHIP_LEAGUES.flatMap((league) =>
    getRoundMovementsForLeague(league)
  )

  if (allEntries.length === 0) return ""

  const parts: string[] = []

  for (const entry of allEntries) {
    if (entry.drawerAction === "move") {
      parts.push(`Stiamo muovendo ${entry.driverName} in ${entry.toLeague}`)
    }

    if (entry.drawerAction === "swap") {
      parts.push(
        `Stiamo scambiando ${entry.driverName} con ${entry.targetDriverName}`
      )
    }

    if (entry.drawerAction === "replace_remove") {
      parts.push(
        `Stiamo sostituendo ${entry.targetDriverName} con ${entry.driverName} in ${entry.toLeague}`
      )
    }
  }

  return parts.map((p) => `• ${p}`).join("\n")
}, [CHAMPIONSHIP_LEAGUES, getRoundMovementsForLeague])

const lastCreatedMovementText = useMemo(() => {
  if (!lastCreatedMovement) return ""

  if (lastCreatedMovement.drawerAction === "move") {
    return `Stiamo muovendo ${lastCreatedMovement.driverName} in ${lastCreatedMovement.toLeague}.`
  }

  if (lastCreatedMovement.drawerAction === "swap") {
    return `Stiamo scambiando ${lastCreatedMovement.driverName} con ${lastCreatedMovement.targetDriverName}.`
  }

  if (lastCreatedMovement.drawerAction === "replace_remove") {
    return `Stiamo sostituendo ${lastCreatedMovement.targetDriverName} con ${lastCreatedMovement.driverName} in ${lastCreatedMovement.toLeague}.`
  }

  return ""
}, [lastCreatedMovement])
  

  return (
    <div
      style={{
        minHeight: "100vh",
        padding: 24,
        color: "white",
        fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial",
        background:
          "radial-gradient(1200px 600px at 15% 10%, rgba(255,215,0,0.14), transparent 50%)," +
          "radial-gradient(900px 500px at 85% 20%, rgba(160,90,255,0.16), transparent 50%)," +
          "linear-gradient(180deg, #0b0d12 0%, #07080c 100%)",
      }}
    >
      {/* UNION - Popup visibilità classifiche provvisorie */}
{unionProvisionalExportDialog !== null && (
  <div
    role="presentation"
    style={{
      position: "fixed",
      inset: 0,
      zIndex: 99999,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: 20,
      background: "rgba(2, 6, 23, 0.88)",
      backdropFilter: "blur(12px)",
    }}
  >
    <div
      role="dialog"
      aria-modal="true"
            aria-labelledby="union-provisional-export-title"
      style={{
        position: "relative",
        width: "100%",
        maxWidth: 480,
        maxHeight: "calc(100dvh - 40px)",
        overflowY: "auto",
        overscrollBehavior: "contain",
        boxSizing: "border-box",
        padding: 30,
        borderRadius: 22,
        border: "1px solid rgba(96,165,250,0.45)",
        background:
          "linear-gradient(145deg, #142448 0%, #090f22 100%)",
        boxShadow: "0 25px 90px rgba(0,0,0,0.65)",
        textAlign: "center",
      }}
    >
      <button
        type="button"
        aria-label="Chiudi"
        onClick={() => setUnionProvisionalExportDialog(null)}
        style={{
          position: "absolute",
          top: 14,
          right: 16,
          background: "transparent",
          border: "none",
          color: "#aabbdc",
          fontSize: 26,
          cursor: "pointer",
        }}
      >
        ×
      </button>

      <div
        style={{
          color: "#93c5fd",
          fontSize: 12,
          fontWeight: 900,
          letterSpacing: 2,
          marginBottom: 16,
        }}
      >
        UNION 2026 · ROUND 2
      </div>

      <h2
        id="union-provisional-export-title"
        style={{
          fontSize: 23,
          fontWeight: 900,
          marginBottom: 12,
          color: "#ffffff",
        }}
      >
        CLASSIFICHE PROVVISORIE
      </h2>

      <p
        style={{
          fontSize: 15,
          lineHeight: 1.6,
          color: "#cbd5e1",
          marginBottom: 28,
        }}
      >
        Vuoi mostrare anche le classifiche provvisorie
        nel portale UNION?
      </p>

      
{/* UNION FINALI - Scelte indipendenti per il portale */}
<div style={{ textAlign: "left", marginBottom: 20 }}>
  <div
    style={{
      color: "#93c5fd",
      fontWeight: 900,
      fontSize: 14,
      marginBottom: 12,
    }}
  >
    1. CLASSIFICHE PROVVISORIE
  </div>

  <div
    style={{
      padding: 16,
      borderRadius: 14,
      background: "#0f172a",
      border: "1px solid #475569",
    }}
  >
    <label
      style={{
        display: "block",
        marginBottom: 14,
        cursor: "pointer",
      }}
    >
      <input
        type="radio"
        name="union-provisional-visibility"
        checked={unionShowProvisionalForExport}
        onChange={() => setUnionShowProvisionalForExport(true)}
        style={{ marginRight: 10 }}
      />
      Mostra nel portale
    </label>

    <label style={{ display: "block", cursor: "pointer" }}>
      <input
        type="radio"
        name="union-provisional-visibility"
        checked={!unionShowProvisionalForExport}
        onChange={() => setUnionShowProvisionalForExport(false)}
        style={{ marginRight: 10 }}
      />
      Non mostrare nel portale
    </label>
  </div>
</div>

<div style={{ textAlign: "left", marginBottom: 24 }}>
  <div
    style={{
      color: "#facc15",
      fontWeight: 900,
      fontSize: 14,
      marginBottom: 12,
    }}
  >
    2. PILOTI FINALISTI
  </div>

  <label
    style={{
      display: "flex",
      alignItems: "center",
      gap: 12,
      padding: 16,
      marginBottom: 12,
      borderRadius: 12,
      background: "#172554",
      border: "1px solid #3b82f6",
      color: "#ffffff",
      fontWeight: 800,
      cursor: "pointer",
    }}
  >
    <input
      type="checkbox"
      checked={unionShowFinalists}
      onChange={(e) => setUnionShowFinalists(e.target.checked)}
      style={{
        width: 19,
        height: 19,
        accentColor: "#facc15",
      }}
    />
    Mostra Piloti Finalisti
  </label>

  <div
    style={{
      padding: 16,
      borderRadius: 14,
      background: "#0f172a",
      border: "1px solid #475569",
      opacity: unionShowFinalists ? 1 : 0.4,
    }}
  >
    <div
      style={{
        fontSize: 12,
        fontWeight: 800,
        color: "#facc15",
        marginBottom: 14,
      }}
    >
      SORGENTE DATI GARA 5
    </div>

    <label
      style={{
        display: "block",
        marginBottom: 14,
        cursor: unionShowFinalists ? "pointer" : "not-allowed",
      }}
    >
      <input
        type="radio"
        name="union-finalists-source"
        checked={unionFinalistsSource === "provisional"}
        disabled={!unionShowFinalists}
        onChange={() => setUnionFinalistsSource("provisional")}
        style={{ marginRight: 10 }}
      />
      Gara 5 – Provvisoria
    </label>

    <label
      style={{
        display: "block",
        cursor: unionShowFinalists ? "pointer" : "not-allowed",
      }}
    >
      <input
        type="radio"
        name="union-finalists-source"
        checked={unionFinalistsSource === "definitive"}
        disabled={!unionShowFinalists}
        onChange={() => setUnionFinalistsSource("definitive")}
        style={{ marginRight: 10 }}
      />
      
      Gara 5 – Definitiva
    </label>
    </div>
</div>

<div style={{ textAlign: "left", marginBottom: 24 }}>
  <div
    style={{
      color: "#facc15",
      fontWeight: 900,
      fontSize: 14,
      marginBottom: 12,
    }}
  >
    3. RISULTATI FINALI ROUND 2
  </div>

  <label
    style={{
      display: "flex",
      alignItems: "center",
      gap: 12,
      padding: 16,
      borderRadius: 12,
      background: "#172554",
      border: "1px solid #3b82f6",
      color: "#ffffff",
      fontWeight: 800,
      cursor: "pointer",
    }}
  >
    <input
      type="checkbox"
      checked={unionShowFinalResults}
      onChange={(e) => setUnionShowFinalResults(e.target.checked)}
      style={{
        width: 19,
        height: 19,
        accentColor: "#facc15",
      }}
    />
    Mostra Risultati Finali
  </label>
</div>

<div style={{ textAlign: "left", marginBottom: 24 }}>
  <div
    style={{
      color: "#facc15",
      fontWeight: 900,
      fontSize: 14,
      marginBottom: 12,
    }}
  >
    4. STATISTICHE UNION 2026
  </div>

  <label
    style={{
      display: "flex",
      alignItems: "center",
      gap: 12,
      padding: 16,
      borderRadius: 12,
      background: "#172554",
      border: "1px solid #3b82f6",
      color: "#ffffff",
      fontWeight: 800,
      cursor: "pointer",
    }}
  >
    <input
      type="checkbox"
      checked={unionShowStatistics && !!unionDefinitiveStatistics}
disabled={!unionDefinitiveStatistics}
onChange={(e) => setUnionShowStatistics(e.target.checked)}
style={{
  width: 19,
  height: 19,
  accentColor: "#38bdf8",
}}
    />
    {unionDefinitiveStatistics
  ? "Mostra Statistiche"
  : "Statistiche definitive non ancora archiviate"}
  </label>
</div>

<div style={{ textAlign: "left", marginBottom: 24 }}>
  <div
    style={{
      color: "#facc15",
      fontWeight: 900,
      fontSize: 14,
      marginBottom: 12,
    }}
  >
    5. SUPERFINALS UNION 2026
  </div>

  <label
    style={{
      display: "flex",
      alignItems: "center",
      gap: 12,
      padding: 16,
      borderRadius: 12,
      background: "#2e1065",
      border: "1px solid #a855f7",
      color: "#ffffff",
      fontWeight: 800,
      cursor: "pointer",
    }}
  >
    <input
      type="checkbox"
      checked={unionShowSuperfinals}
      onChange={(e) => setUnionShowSuperfinals(e.target.checked)}
      style={{
        width: 19,
        height: 19,
        accentColor: "#a855f7",
      }}
    />
    Mostra Superfinals
  </label>
</div>

<button
  type="button"
  onClick={() => {
    const mode = unionProvisionalExportDialog
    if (mode === null) return

    if (unionShowProvisionalForExport) {
      const now = new Date()
      const giorno = String(now.getDate()).padStart(2, "0")
      const mese = String(now.getMonth() + 1).padStart(2, "0")
      const anno = now.getFullYear()
      const ore = String(now.getHours()).padStart(2, "0")
      const minuti = String(now.getMinutes()).padStart(2, "0")

      setUnionProvisionalUpdateDate(`${giorno}/${mese}/${anno}`)
      setUnionProvisionalUpdateTime(`${ore}:${minuti}`)
    }

    setUnionProvisionalExportDialog(null)
    setUnionOfficialRaceDialog(mode)
  }}
  style={{
    width: "100%",
    padding: "16px 12px",
    borderRadius: 14,
    border: "1px solid #60a5fa",
    background: "linear-gradient(135deg, #2563eb, #1d4ed8)",
    color: "#ffffff",
    fontWeight: 900,
    fontSize: 15,
    cursor: "pointer",
  }}
>
  CONFERMA E PROSEGUI
</button>

    </div>
  </div>
)}
{unionOfficialRaceDialog !== null && (
  <div
    style={{
      position: "fixed",
      inset: 0,
      zIndex: 10001,
      background: "rgba(0,0,0,0.85)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: 20,
    }}
  >
    <div
      style={{
        width: "100%",
        maxWidth: 820,
        maxHeight: "calc(100dvh - 40px)",
overflowY: "auto",
boxSizing: "border-box",
        padding: 28,
        borderRadius: 20,
        border: "1px solid #3b82f6",
        background: "#0f172a",
        boxShadow: "0 20px 80px rgba(0,0,0,0.6)",
        color: "#ffffff",
      }}
    >
      <h2 style={{ fontSize: 22, fontWeight: 900, marginBottom: 14 }}>
        CLASSIFICHE UFFICIALI
      </h2>

      <p style={{ color: "#cbd5e1", marginBottom: 22 }}>
        A quale gara devono riferirsi le classifiche ufficiali
        del portale?
      </p>

      <select
        value={unionOfficialRaceForExport ?? ""}
        onChange={async (e) => {
  const race = Number(e.target.value) || null

  setUnionOfficialRaceForExport(race)
  setUnionOfficialLeagueHtmls({})

  if (race === null) return

  try {
    const htmls = await loadUnionOfficialHtmls(race)

    if (
      htmls &&
      UNION_RANKS.every(
        (rank) =>
          typeof htmls[rank] === "string" &&
          htmls[rank]!.length > 0
      )
    ) {
      setUnionOfficialLeagueHtmls(htmls)
    }
  } catch (error) {
    console.error("Errore recupero HTML ufficiali:", error)
  }
}}
        style={{
          width: "100%",
          padding: 14,
          borderRadius: 12,
          background: "#1e293b",
          color: "#ffffff",
          border: "1px solid #64748b",
          marginBottom: 24,
          fontSize: 16,
        }}
      >
        <option value="">Seleziona una gara</option>
        {UNION_RACE_OPTIONS.filter(
  (race) =>
    
race.value <= currentRace ||

    (
      race.value === currentRace &&
            (
        unionShowFinalists ||
        unionShowFinalResults ||
        unionShowStatistics ||
        unionShowSuperfinals
      )
    )
).map((race) => (
          <option key={race.value} value={race.value}>
            {race.label}
          </option>
        ))}
      </select>

            <input
  id="union-official-html-upload"
  type="file"
  accept=".html,.htm"
  multiple
  style={{ display: "none" }}
  onChange={async (e) => {
    const input = e.currentTarget
const files = Array.from(input.files ?? [])
    if (files.length === 0) return

    if (
      files.length !== 6 ||
      files.some((file) => !/\.html?$/i.test(file.name))
    ) {
      alert("Seleziona esattamente 6 file HTML.")
      input.value = ""
      return
    }

    const contents = await Promise.all(
      files.map(async (file) => ({
        name: file.name,
        html: await file.text(),
      }))
    )

    const recognized: Partial<
  Record<ChampionshipLeagueKey, string>
> = {}

for (const file of contents) {
  const filename = file.name
    .toUpperCase()
    .replace(/[_-]/g, " ")

  const league = UNION_RANKS.find((rank) => {
    const escaped = rank.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    return new RegExp(
      `(^|[^A-Z])${escaped}([^A-Z]|$)`
    ).test(filename)
  })

  if (!league || recognized[league]) {
    alert(
      `Impossibile riconoscere una lega oppure lega duplicata: ${file.name}`
    )
    return
  }

  recognized[league] = file.html
}

if (UNION_RANKS.some((rank) => !recognized[rank])) {
  alert("Manca almeno una delle sei leghe.")
  return
}

setUnionOfficialLeagueHtmls(recognized)
try {
  if (unionOfficialRaceForExport !== null) {
    await saveUnionOfficialHtmls(
      unionOfficialRaceForExport,
      recognized
    )
  }
} catch (error) {
  console.error("Errore salvataggio HTML ufficiali:", error)
}
    input.value = ""
  }}
/>
      
            <div
        onDragOver={(e) => {
          e.preventDefault()
          e.currentTarget.style.borderColor = "#60a5fa"
        }}
        onDragLeave={(e) => {
          e.currentTarget.style.borderColor = "#475569"
        }}
        onDrop={(e) => {
          e.preventDefault()
          e.currentTarget.style.borderColor = "#475569"

          const input = document.getElementById(
            "union-official-html-upload"
          ) as HTMLInputElement | null

          if (!input) return
          input.files = e.dataTransfer.files
          input.dispatchEvent(
            new Event("change", { bubbles: true })
          )
        }}
        onClick={() => {
          document.getElementById(
            "union-official-html-upload"
          )?.click()
        }}
        style={{
          border: "2px dashed #475569",
          borderRadius: 16,
          padding: "28px 16px",
          marginBottom: 24,
          background: "#1e293b",
          textAlign: "center",
          cursor: "pointer",
        }}
      >
        <div style={{ fontSize: 36, marginBottom: 10 }}>📂</div>

        <div style={{ fontSize: 16, fontWeight: 900 }}>
          TRASCINA QUI I 6 HTML
        </div>

        <div
  style={{
    marginBottom: 22,
    padding: 14,
    borderRadius: 12,
    background: "#1e293b",
    border: "1px solid #334155",
  }}
>
  <div
    style={{
      fontWeight: 900,
      marginBottom: 12,
      color: "#93c5fd",
    }}
  >
    HTML UFFICIALI CARICATI:{" "}
    {
      UNION_RANKS.filter(
        (rank) => !!unionOfficialLeagueHtmls[rank]
      ).length
    }/6
  </div>

  <div
    style={{
      display: "grid",
      gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
      gap: 8,
      fontSize: 13,
    }}
  >
    {UNION_RANKS.map((rank) => (
      <div key={rank}>
        {unionOfficialLeagueHtmls[rank] ? "✅" : "⬜"}{" "}
        {rank}
      </div>
    ))}
  </div>
</div>
        
        <div
          style={{
            color: "#94a3b8",
            fontSize: 13,
            marginTop: 8,
          }}
        >
          Oppure clicca per selezionarli tutti insieme
        </div>
      </div>
      
      {unionShowProvisionalForExport && (
  <>
    <div
  style={{
    marginBottom: 24,
    padding: 16,
    borderRadius: 14,
    border: "1px solid #334155",
    background: "#1e293b",
  }}
>
  <div
    style={{
      fontWeight: 900,
      color: "#93c5fd",
      marginBottom: 12,
    }}
  >
    GIORNATE PROVVISORIE DA PUBBLICARE
  </div>

  {Object.entries(UNION_PROVISIONAL_DAYS).map(([day, lobbies]) => (
    <label
      key={day}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "8px 0",
        cursor: "pointer",
      }}
    >
      <input
        type="checkbox"
        checked={unionPublishedProvisionalDays.includes(day)}
        onChange={(e) => {
          setUnionPublishedProvisionalDays((previous) =>
            e.target.checked
              ? [...previous, day]
              : previous.filter((item) => item !== day)
          )
        }}
      />

      <span>
        {day.toUpperCase()} — {lobbies[0]}–{lobbies[lobbies.length - 1]}
      </span>
    </label>
  ))}
</div>
      
      {/* UNION - Data e ora aggiornamento classifiche provvisorie */}
<div
  style={{
    marginBottom: 24,
    padding: 16,
    borderRadius: 14,
    border: "1px solid #334155",
    background: "#1e293b",
  }}
>
  <div
    style={{
      fontWeight: 900,
      color: "#93c5fd",
      marginBottom: 12,
    }}
  >
    DATA E ORA AGGIORNAMENTO PROVVISORIE
  </div>

  <div
    style={{
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: 12,
    }}
  >
    <label style={{ fontSize: 13, color: "#cbd5e1" }}>
      DATA
      <input
        type="text"
        value={unionProvisionalUpdateDate}
        onChange={(e) =>
          setUnionProvisionalUpdateDate(e.target.value)
        }
        placeholder="GG/MM/AAAA"
        style={{
          width: "100%",
          marginTop: 6,
          padding: 10,
          borderRadius: 8,
          border: "1px solid #475569",
          background: "#0f172a",
          color: "#ffffff",
          boxSizing: "border-box",
        }}
      />
    </label>

    <label style={{ fontSize: 13, color: "#cbd5e1" }}>
      ORA
      <input
        type="text"
        value={unionProvisionalUpdateTime}
        onChange={(e) =>
          setUnionProvisionalUpdateTime(e.target.value)
        }
        placeholder="HH:MM"
        style={{
          width: "100%",
          marginTop: 6,
          padding: 10,
          borderRadius: 8,
          border: "1px solid #475569",
          background: "#0f172a",
          color: "#ffffff",
          boxSizing: "border-box",
        }}
      />
    </label>
    </div>
</div>
  </>
)}

<div style={{ display: "flex", gap: 12 }}>
        <button
          type="button"
          onClick={() => {
            setUnionOfficialRaceDialog(null)
            setUnionOfficialRaceForExport(null)
          }}
          style={{
            flex: 1,
            padding: 14,
            borderRadius: 12,
            background: "#334155",
            color: "#ffffff",
            border: "none",
            cursor: "pointer",
            fontWeight: 800,
          }}
        >
          ANNULLA
        </button>

        <button
          type="button"
          disabled={
  unionOfficialRaceForExport === null ||
  UNION_RANKS.some(
    (rank) => !unionOfficialLeagueHtmls[rank]
  )
}
          onClick={() => {
  if (unionOfficialRaceForExport === null) return

  const preview = unionOfficialRaceDialog === "preview"
  const officialRace = unionOfficialRaceForExport

  setUnionOfficialRaceDialog(null)
  setUnionOfficialRaceForExport(null)

  void downloadChampionshipGeneralHtmlExport(
  preview,
  unionShowProvisionalForExport,
  officialRace,
  unionShowFinalists,
  unionFinalistsSource,
  unionShowFinalResults,
  unionShowStatistics && !!unionDefinitiveStatistics,
  unionShowSuperfinals
)
}}
          style={{
            flex: 1,
            padding: 14,
            borderRadius: 12,
            background:
              unionOfficialRaceForExport === null ? "#475569" : "#2563eb",
            color: "#ffffff",
            border: "none",
            cursor:
              unionOfficialRaceForExport === null
                ? "not-allowed"
                : "pointer",
            fontWeight: 900,
          }}
        >
          CONFERMA
        </button>
      </div>
    </div>
  </div>
)}
      
{unionFinalistsManagerOpen && (
  <div
    style={{
      position: "fixed",
      inset: 0,
      zIndex: 99999,
      background: "rgba(0,0,0,0.88)",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      padding: 20,
    }}
  >
    <div
      style={{
        width: "100%",
        maxWidth: 1050,
        maxHeight: "90vh",
        overflowY: "auto",
        padding: 24,
        borderRadius: 18,
        background: "#0f172a",
        border: "1px solid rgba(250,204,21,0.45)",
        color: "#ffffff",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 20,
        }}
      >
        <h2 style={{ color: "#facc15", fontWeight: 900 }}>
          🏁 GESTIONE FINALISTI
        </h2>

        <button
          type="button"
          onClick={() => setUnionFinalistsManagerOpen(false)}
          style={{
            padding: "9px 15px",
            borderRadius: 10,
            background: "#334155",
            color: "#ffffff",
            border: "none",
            cursor: "pointer",
            fontWeight: 800,
          }}
        >
          CHIUDI ✕
        </button>
      </div>

      <div
        style={{
          display: "flex",
          gap: 8,
          flexWrap: "wrap",
          marginBottom: 20,
        }}
      >
        {UNION_RANKS.map((league) => (
          <button
            key={league}
            type="button"
            onClick={() => setSelectedLeague(league)}
            style={{
              padding: "9px 14px",
              borderRadius: 10,
              background:
                selectedLeague === league ? "#facc15" : "#1e293b",
              color:
                selectedLeague === league ? "#111827" : "#ffffff",
              border: "1px solid rgba(250,204,21,0.35)",
              fontWeight: 900,
              cursor: "pointer",
            }}
          >
            {league}
          </button>
        ))}
      </div>

      
<div
  style={{
    padding: 16,
    borderRadius: 12,
    background: "#111827",
    border: "1px solid rgba(250,204,21,0.25)",
  }}
>
  <div
    style={{
      color: "#facc15",
      fontWeight: 900,
      fontSize: 14,
      marginBottom: 12,
    }}
  >
    FINALISTI — {selectedLeague}
  </div>

  {(driverChampionshipByLeague[selectedLeague] || [])
    .filter(
      (driver) =>
        !(unionFinalistsExcluded[selectedLeague] || []).some(
          (name) =>
            normalizeDriverLookupName(name) ===
            normalizeDriverLookupName(driver.pilota)
        )
    )
    .slice(0, 14)
    .map((driver, index) => (
      <div
        key={driver.pilota}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "9px 12px",
          borderBottom: "1px solid rgba(255,255,255,0.08)",
          fontSize: 13,
        }}
      >
        <span
          style={{
            width: 34,
            color: "#facc15",
            fontWeight: 900,
          }}
        >
          {index + 1}°
        </span>

        <span style={{ flex: 1, fontWeight: 700 }}>
          {driver.pilota}
        </span>

        <button
          type="button"
          onClick={() => {
            setUnionFinalistsExcluded((previous) => ({
              ...previous,
              [selectedLeague]: [
                ...(previous[selectedLeague] || []),
                driver.pilota,
              ],
            }))
          }}
          style={{
            padding: "7px 12px",
            borderRadius: 8,
            border: "1px solid rgba(239,68,68,0.55)",
            background: "rgba(239,68,68,0.12)",
            color: "#f87171",
            fontSize: 11,
            fontWeight: 900,
            cursor: "pointer",
          }}
        >
          ESCLUDI
        </button>
      </div>
    ))}

  {(unionFinalistsExcluded[selectedLeague] || []).length > 0 && (
    <div
      style={{
        marginTop: 20,
        paddingTop: 14,
        borderTop: "1px solid rgba(239,68,68,0.35)",
      }}
    >
      <div
        style={{
          color: "#f87171",
          fontWeight: 900,
          fontSize: 13,
          marginBottom: 10,
        }}
      >
        PILOTI ESCLUSI
      </div>

      {(unionFinalistsExcluded[selectedLeague] || []).map((pilot) => (
        <div
          key={pilot}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "9px 12px",
            borderBottom: "1px solid rgba(255,255,255,0.08)",
            fontSize: 13,
          }}
        >
          <span style={{ flex: 1, color: "#fca5a5", fontWeight: 700 }}>
            {pilot}
          </span>

          <button
            type="button"
            onClick={() => {
              setUnionFinalistsExcluded((previous) => ({
                ...previous,
                [selectedLeague]: (
                  previous[selectedLeague] || []
                ).filter(
                  (name) =>
                    normalizeDriverLookupName(name) !==
                    normalizeDriverLookupName(pilot)
                ),
              }))
            }}
            style={{
              padding: "7px 12px",
              borderRadius: 8,
              border: "1px solid rgba(34,197,94,0.55)",
              background: "rgba(34,197,94,0.12)",
              color: "#4ade80",
              fontSize: 11,
              fontWeight: 900,
              cursor: "pointer",
            }}
          >
            RIPRISTINA
          </button>
        </div>
      ))}
    </div>
  )}
</div>

    </div>
  </div>
)}

{unionStatisticsManagerOpen && (
    <div
    style={{
      position: "fixed",
      inset: 0,
      zIndex: 99999,
      background: "rgba(0,0,0,0.88)",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      padding: 20,
      overflow: "hidden",
      overscrollBehavior: "contain",
    }}
    onWheel={(e) => e.stopPropagation()}
  >
    <div
      style={{
        width: "100%",
maxWidth: 900,
maxHeight: "calc(100dvh - 40px)",
overflowY: "auto",
overscrollBehavior: "contain",
boxSizing: "border-box",
flexShrink: 0,
padding: 24,
borderRadius: 18,
        background: "#0f172a",
        border: "1px solid rgba(56,189,248,0.45)",
        color: "#ffffff",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 16,
        }}
      >
        <h2 style={{ color: "#38bdf8", fontWeight: 900 }}>
          📊 GESTIONE STATISTICHE
        </h2>

        <button
          type="button"
          onClick={() => setUnionStatisticsManagerOpen(false)}
          style={{
            padding: "9px 15px",
            borderRadius: 10,
            background: "#334155",
            color: "#ffffff",
            border: "none",
            cursor: "pointer",
            fontWeight: 800,
          }}
        >
          CHIUDI ✕
        </button>
      </div>

      <p style={{ marginTop: 24, color: "#cbd5e1" }}>
        STATISTICHE UNION 2026 — ROUND 2
      </p>

      <p style={{ color: "#94a3b8" }}>
  Importa il backup JSON aggiornato dopo Gara 5.
  I dati saranno utilizzati esclusivamente per le statistiche.
</p>

<div
  onDragOver={(event) => {
    event.preventDefault()
    event.currentTarget.style.borderColor = "#38bdf8"
    event.currentTarget.style.background = "rgba(56,189,248,0.18)"
  }}
  onDragLeave={(event) => {
    event.preventDefault()
    event.currentTarget.style.borderColor = "rgba(56,189,248,0.45)"
    event.currentTarget.style.background = "rgba(56,189,248,0.06)"
  }}
  onDrop={async (event) => {
    event.preventDefault()
    event.currentTarget.style.borderColor = "rgba(56,189,248,0.45)"
    event.currentTarget.style.background = "rgba(56,189,248,0.06)"

    const file = event.dataTransfer.files?.[0]

    if (file) {
      if (!file.name.toLowerCase().endsWith(".json")) {
        setUnionStatisticsImportError(
          "Seleziona un file JSON valido."
        )
        return
      }

      await importUnionStatisticsBackup(file)
    }
  }}
  style={{
    marginTop: 20,
    padding: "32px 20px",
    borderRadius: 16,
    border: "2px dashed rgba(56,189,248,0.45)",
    background: "rgba(56,189,248,0.06)",
    textAlign: "center",
    transition: "background 0.2s, border-color 0.2s",
  }}
>
  <div style={{ fontSize: 36, marginBottom: 12 }}>
    📁
  </div>

  <div
    style={{
      color: "#38bdf8",
      fontSize: 17,
      fontWeight: 900,
      marginBottom: 10,
    }}
  >
    TRASCINA QUI IL BACKUP JSON
  </div>

  <p style={{ color: "#94a3b8", fontSize: 13 }}>
    Oppure clicca qui sotto per selezionarlo
  </p>

  <label
    style={{
      display: "inline-block",
      marginTop: 12,
      padding: "11px 20px",
      borderRadius: 10,
      background: "rgba(56,189,248,0.15)",
      border: "1px solid #38bdf8",
      color: "#38bdf8",
      fontWeight: 900,
      cursor: "pointer",
    }}
  >
    SELEZIONA FILE JSON

    <input
      type="file"
      accept=".json,application/json"
      style={{ display: "none" }}
      onChange={async (event) => {
        const file = event.target.files?.[0]

        if (file) {
          await importUnionStatisticsBackup(file)
        }

        event.target.value = ""
      }}
    />
  </label>
</div>

{unionStatisticsImportError && (
  <p style={{ marginTop: 16, color: "#f87171" }}>
    ❌ {unionStatisticsImportError}
  </p>
)}

{unionDefinitiveStatistics && (
  <div
    style={{
      marginTop: 20,
      padding: 16,
      borderRadius: 12,
      border: "1px solid rgba(34,197,94,0.45)",
      background: "rgba(34,197,94,0.10)",
      color: "#86efac",
      fontWeight: 900,
      textAlign: "center",
    }}
  >
    ✓ STATISTICHE DEFINITIVE PRESENTI IN ARCHIVIO
  </div>
)}

{unionStatisticsBackup && (
  <div
    style={{
      marginTop: 24,
      padding: 18,
      borderRadius: 12,
      background: "rgba(34,197,94,0.10)",
      border: "1px solid rgba(34,197,94,0.45)",
    }}
  >
    <div
  style={{
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  }}
>
  <div style={{ color: "#4ade80", fontWeight: 900 }}>
    ✅ BACKUP IMPORTATO
  </div>

  <button
    type="button"
    onClick={() => {
      setUnionStatisticsBackup(null)
      setUnionStatisticsImportError("")
    }}
    style={{
      padding: "8px 14px",
      borderRadius: 10,
      border: "1px solid rgba(248,113,113,0.6)",
      background: "rgba(239,68,68,0.12)",
      color: "#f87171",
      fontSize: 12,
      fontWeight: 900,
      cursor: "pointer",
      whiteSpace: "nowrap",
    }}
  >
    🗑️ RIMUOVI BACKUP
  </button>
</div>

    <p>
      Data backup:{" "}
      {new Date(unionStatisticsBackup.savedAt).toLocaleString("it-IT")}
    </p>

    <p>Gare rilevate: 1, 2, 3, 4, 5</p>

        <p style={{ color: "#94a3b8", fontSize: 13 }}>
      Nessun dato del campionato è stato modificato.
    </p>
  </div>
)}

{(unionStatisticsBackup || unionDefinitiveStatistics) && (
  <div>

{unionStatisticsPodiums && (
  <div
    style={{
      marginTop: 24,
      paddingTop: 20,
      borderTop: "1px solid rgba(255,255,255,0.15)",
    }}
  >
    <h3
      style={{
        color: "#facc15",
        fontSize: 18,
        fontWeight: 900,
        marginBottom: 16,
      }}
    >
            🏆 MEDAGLIERE UNION R2 2026
    </h3>

    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 16,
        marginBottom: 18,
        color: "#cbd5e1",
        fontSize: 13,
      }}
    >
      <span>
        Lobby analizzate:{" "}
        <strong>{unionStatisticsPodiums.lobbiesChecked}</strong>
      </span>

      <span>
        Podi attribuiti:{" "}
        <strong>{unionStatisticsPodiums.totalPodiums}</strong>
      </span>

      <span>
        Team individuati:{" "}
        <strong>{unionStatisticsPodiums.ranking.length}</strong>
      </span>
    </div>

    <div style={{ width: "100%", overflowX: "auto" }}>
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: 13,
          color: "#ffffff",
        }}
      >
        <thead>
          <tr style={{ color: "#38bdf8" }}>
            <th style={{ padding: 10, textAlign: "left" }}>POS.</th>
            <th style={{ padding: 10, textAlign: "left" }}>TEAM</th>
            <th style={{ padding: 10, textAlign: "center" }}>🥇</th>
            <th style={{ padding: 10, textAlign: "center" }}>🥈</th>
            <th style={{ padding: 10, textAlign: "center" }}>🥉</th>
            <th style={{ padding: 10, textAlign: "right" }}>
              PODI TOTALI
            </th>
                        <th style={{ padding: 10, textAlign: "right" }}>
  % PODI
</th>
          </tr>
        </thead>

        <tbody>
          {unionStatisticsPodiums.ranking.map((item, index) => (
            <tr
              key={item.team}
              style={{
                borderTop: "1px solid rgba(255,255,255,0.10)",
              }}
            >
              <td style={{ padding: 10 }}>{index + 1}°</td>

              <td style={{ padding: 10, fontWeight: 800 }}>
                {item.team}
              </td>

              <td style={{
                padding: 10,
                textAlign: "center",
                color: "#facc15",
                fontWeight: 900,
              }}>
                {item.first}
              </td>

              <td style={{
                padding: 10,
                textAlign: "center",
                color: "#d1d5db",
                fontWeight: 900,
              }}>
                {item.second}
              </td>

              <td style={{
                padding: 10,
                textAlign: "center",
                color: "#cd7f32",
                fontWeight: 900,
              }}>
                {item.third}
              </td>

              <td style={{
                padding: 10,
                textAlign: "right",
                color: "#facc15",
                fontWeight: 900,
              }}>
                {item.podiums}
              </td>

                            <td style={{
  padding: 10,
  textAlign: "right",
  color: "#38bdf8",
  fontWeight: 900,
}}>
  {item.percentage.toFixed(2)}%
</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

        <div
      style={{
        marginTop: 16,
        padding: "12px 14px",
        borderRadius: 10,
        background: "rgba(56,189,248,0.06)",
        border: "1px solid rgba(56,189,248,0.20)",
        color: "#94a3b8",
        fontSize: 12,
        lineHeight: 1.7,
      }}
    >
      <strong style={{ color: "#38bdf8" }}>
        CRITERI DEL MEDAGLIERE
      </strong>

      <div>
        Ordinamento per numero di ori, argenti e bronzi.
      </div>

      <div>
  % PODI: incidenza percentuale dei podi conquistati
  da ciascun Team sul totale del Round 2.
</div>

      <div>
        Statistiche riferite alle Gare 1–5, Finali escluse.
      </div>
    </div>

    {unionStatisticsPodiums.missingPodiums.length > 0 && (
      <div style={{
        marginTop: 16,
        padding: 14,
        borderRadius: 10,
        background: "rgba(251,191,36,0.08)",
        border: "1px solid rgba(251,191,36,0.35)",
        color: "#fcd34d",
        fontSize: 12,
      }}>
        <strong>
          ⚠️ PODI NON VALIDI O MANCANTI (
          {unionStatisticsPodiums.missingPodiums.length})
        </strong>

        {unionStatisticsPodiums.missingPodiums.map((item, index) => (
          <div key={index} style={{ padding: "3px 0" }}>
            {item}
          </div>
        ))}
      </div>
    )}

    {unionStatisticsPodiums.unresolvedPilots.length > 0 && (
      <div style={{
        marginTop: 16,
        color: "#fca5a5",
        fontSize: 12,
      }}>
        <strong>
          ⚠️ Piloti a podio senza Team riconosciuto:
        </strong>

        {unionStatisticsPodiums.unresolvedPilots.map((item, index) => (
          <div key={index} style={{ padding: "3px 0" }}>
            {item}
          </div>
        ))}
      </div>
    )}
  </div>
)}

{unionStatisticsPoles && (
  <div
    style={{
      marginTop: 24,
      paddingTop: 20,
      borderTop: "1px solid rgba(255,255,255,0.15)",
    }}
  >
    <h3
      style={{
        color: "#facc15",
        fontSize: 18,
        fontWeight: 900,
        marginBottom: 16,
      }}
    >
      ⏱️ POLE POSITION PER TEAM
    </h3>

    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 20,
        marginBottom: 16,
        color: "#94a3b8",
        fontSize: 13,
      }}
    >
      <div>
        Lobby analizzate:{" "}
        <strong>{unionStatisticsPoles.lobbiesChecked}</strong>
      </div>

      <div>
        Pole Position totali:{" "}
        <strong style={{ color: "#facc15" }}>
          {unionStatisticsPoles.totalPoles}
        </strong>
      </div>

      <div>
        Team:{" "}
        <strong>{unionStatisticsPoles.ranking.length}</strong>
      </div>
    </div>

    <div style={{ overflowX: "auto" }}>
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: 13,
        }}
      >
        <thead>
          <tr style={{ color: "#38bdf8" }}>
            <th style={{ padding: 10, textAlign: "left" }}>
              POS.
            </th>

            <th style={{ padding: 10, textAlign: "left" }}>
              TEAM
            </th>

            <th style={{ padding: 10, textAlign: "right" }}>
              POLE POSITION
            </th>

            <th style={{ padding: 10, textAlign: "right" }}>
              % POLE
            </th>
          </tr>
        </thead>

        <tbody>
          {unionStatisticsPoles.ranking.map((item, index) => (
            <tr
              key={item.team}
              style={{
                borderTop: "1px solid rgba(255,255,255,0.10)",
              }}
            >
              <td style={{ padding: 10 }}>
                {index + 1}°
              </td>

              <td style={{ padding: 10, fontWeight: 800 }}>
                {item.team}
              </td>

              <td
                style={{
                  padding: 10,
                  textAlign: "right",
                  color: "#facc15",
                  fontWeight: 900,
                }}
              >
                {item.poles}
              </td>

              <td
                style={{
                  padding: 10,
                  textAlign: "right",
                  color: "#38bdf8",
                  fontWeight: 900,
                }}
              >
                {item.percentage.toFixed(2)}%
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    <div
      style={{
        marginTop: 16,
        padding: "12px 14px",
        borderRadius: 10,
        background: "rgba(56,189,248,0.06)",
        border: "1px solid rgba(56,189,248,0.20)",
        color: "#94a3b8",
        fontSize: 12,
        lineHeight: 1.7,
      }}
    >
      <strong style={{ color: "#38bdf8" }}>
        CRITERI DELLA CLASSIFICA
      </strong>

      <div>
        % POLE: incidenza percentuale delle Pole Position
        conquistate da ciascun Team sul totale del Round 2.
      </div>

      <div>
        Ordinamento per percentuale decrescente.
      </div>

      <div>
        Statistiche riferite alle Gare 1–5, Finali escluse.
      </div>
    </div>

    {unionStatisticsPoles.missingPoles.length > 0 && (
      <div
        style={{
          marginTop: 16,
          color: "#fb923c",
          fontSize: 12,
        }}
      >
        <strong>
          ⚠️ Pole Position mancanti o non univoche (
          {unionStatisticsPoles.missingPoles.length})
        </strong>

        {unionStatisticsPoles.missingPoles.map(
          (item, index) => (
            <div key={index} style={{ padding: "3px 0" }}>
              {item}
            </div>
          )
        )}
      </div>
    )}

    {unionStatisticsPoles.unresolvedPilots.length > 0 && (
      <div
        style={{
          marginTop: 16,
          color: "#fca5a5",
          fontSize: 12,
        }}
      >
        <strong>
          ⚠️ Pole Position senza Team riconosciuto (
          {unionStatisticsPoles.unresolvedPilots.length})
        </strong>

        {unionStatisticsPoles.unresolvedPilots.map(
          (item, index) => (
            <div key={index} style={{ padding: "3px 0" }}>
              {item}
            </div>
          )
        )}
      </div>
    )}
  </div>
)}

{unionStatisticsFastestLaps && (
  <div
    style={{
      marginTop: 24,
      paddingTop: 20,
      borderTop: "1px solid rgba(255,255,255,0.15)",
    }}
  >
    <h3
      style={{
        color: "#facc15",
        fontSize: 18,
        fontWeight: 900,
        marginBottom: 16,
      }}
    >
      ⚡ GIRI VELOCI PER TEAM
    </h3>

    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 20,
        marginBottom: 16,
        color: "#94a3b8",
        fontSize: 13,
      }}
    >
      <div>
        Lobby analizzate:{" "}
        <strong>{unionStatisticsFastestLaps.lobbiesChecked}</strong>
      </div>

      <div>
        Giri Veloci totali:{" "}
        <strong style={{ color: "#b67cff" }}>
          {unionStatisticsFastestLaps.totalFastestLaps}
        </strong>
      </div>

      <div>
        Team:{" "}
        <strong>{unionStatisticsFastestLaps.ranking.length}</strong>
      </div>
    </div>

    <div style={{ overflowX: "auto" }}>
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: 13,
        }}
      >
        <thead>
          <tr style={{ color: "#38bdf8" }}>
            <th style={{ padding: 10, textAlign: "left" }}>
              POS.
            </th>

            <th style={{ padding: 10, textAlign: "left" }}>
              TEAM
            </th>

            <th style={{ padding: 10, textAlign: "right" }}>
              GIRI VELOCI
            </th>

            <th style={{ padding: 10, textAlign: "right" }}>
              % GV
            </th>
          </tr>
        </thead>

        <tbody>
          {unionStatisticsFastestLaps.ranking.map((item, index) => (
            <tr
              key={item.team}
              style={{
                borderTop: "1px solid rgba(255,255,255,0.10)",
              }}
            >
              <td style={{ padding: 10 }}>
                {index + 1}°
              </td>

              <td style={{ padding: 10, fontWeight: 800 }}>
                {item.team}
              </td>

              <td
                style={{
                  padding: 10,
                  textAlign: "right",
                  color: "#b67cff",
                  fontWeight: 900,
                }}
              >
                {item.fastestLaps}
              </td>

              <td
                style={{
                  padding: 10,
                  textAlign: "right",
                  color: "#38bdf8",
                  fontWeight: 900,
                }}
              >
                {item.percentage.toFixed(2)}%
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    <div
      style={{
        marginTop: 16,
        padding: "12px 14px",
        borderRadius: 10,
        background: "rgba(56,189,248,0.06)",
        border: "1px solid rgba(56,189,248,0.20)",
        color: "#94a3b8",
        fontSize: 12,
        lineHeight: 1.7,
      }}
    >
      <strong style={{ color: "#38bdf8" }}>
        CRITERI DELLA CLASSIFICA
      </strong>

      <div>
        % GV: incidenza percentuale dei Giri Veloci
        conquistati da ciascun Team sul totale del Round 2.
      </div>

      <div>
        Ordinamento per percentuale decrescente.
      </div>

      <div>
        Statistiche riferite alle Gare 1–5, Finali escluse.
      </div>
    </div>

    {unionStatisticsFastestLaps.missingFastestLaps.length > 0 && (
      <div
        style={{
          marginTop: 16,
          color: "#fb923c",
          fontSize: 12,
        }}
      >
        <strong>
          ⚠️ Giri Veloci mancanti o non univoci (
          {unionStatisticsFastestLaps.missingFastestLaps.length})
        </strong>

        {unionStatisticsFastestLaps.missingFastestLaps.map(
          (item, index) => (
            <div key={index} style={{ padding: "3px 0" }}>
              {item}
            </div>
          )
        )}
      </div>
    )}

    {unionStatisticsFastestLaps.unresolvedPilots.length > 0 && (
      <div
        style={{
          marginTop: 16,
          color: "#fca5a5",
          fontSize: 12,
        }}
      >
        <strong>
          ⚠️ Giri Veloci senza Team riconosciuto (
          {unionStatisticsFastestLaps.unresolvedPilots.length})
        </strong>

        {unionStatisticsFastestLaps.unresolvedPilots.map(
          (item, index) => (
            <div key={index} style={{ padding: "3px 0" }}>
              {item}
            </div>
          )
        )}
      </div>
    )}
  </div>
)}

{unionStatisticsCarUsage && (
  <div
    style={{
      marginTop: 24,
      paddingTop: 20,
      borderTop: "1px solid rgba(255,255,255,0.15)",
    }}
  >
    <h3
      style={{
        color: "#facc15",
        fontSize: 18,
        fontWeight: 900,
        marginBottom: 16,
      }}
    >
      🚘 VETTURE UTILIZZATE
    </h3>

    <div style={{ overflowX: "auto" }}>
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: 13,
        }}
      >
        <thead>
          <tr style={{ color: "#38bdf8" }}>
            <th style={{ padding: 10, textAlign: "left", width: "10%" }}>
              POS.
            </th>

            <th style={{ padding: 10, textAlign: "left" }}>
              VETTURA
            </th>

            <th style={{ padding: 10, textAlign: "right", width: "35%" }}>
              % UTILIZZO
            </th>
          </tr>
        </thead>

        <tbody>
          {unionStatisticsCarUsage.ranking.map((item, index) => (
            <tr
              key={item.car}
              style={{
                borderTop: "1px solid rgba(255,255,255,0.10)",
              }}
            >
              <td style={{ padding: 10 }}>
                {index + 1}°
              </td>

              <td style={{ padding: 10, fontWeight: 800 }}>
                {item.car}
              </td>

              <td style={{ padding: 10 }}>
                <div
                  style={{
                    textAlign: "right",
                    color: "#38bdf8",
                    fontWeight: 900,
                    marginBottom: 6,
                  }}
                >
                  {item.percentage.toFixed(2)}%
                </div>

                <div
                  style={{
                    width: "100%",
                    height: 7,
                    borderRadius: 999,
                    background: "rgba(255,255,255,0.08)",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${item.percentage}%`,
                      height: "100%",
                      borderRadius: 999,
                      background: "#38bdf8",
                    }}
                  />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    <div
      style={{
        marginTop: 16,
        padding: "12px 14px",
        borderRadius: 10,
        background: "rgba(56,189,248,0.06)",
        border: "1px solid rgba(56,189,248,0.20)",
        color: "#94a3b8",
        fontSize: 12,
        lineHeight: 1.7,
      }}
    >
      <strong style={{ color: "#38bdf8" }}>
        CRITERI DELLA CLASSIFICA
      </strong>

      <div>
        Percentuale di utilizzo di ciascuna vettura
        sul totale delle vetture registrate in Gara 1.
      </div>

      <div>
        Ordinamento per percentuale decrescente.
      </div>
    </div>
  </div>
)}

{unionStatisticsAbsoluteRecords && (
  <div
    style={{
      marginTop: 24,
      paddingTop: 20,
      borderTop: "1px solid rgba(255,255,255,0.15)",
    }}
  >
    <h3
      style={{
        color: "#facc15",
        fontSize: 18,
        fontWeight: 900,
        marginBottom: 16,
      }}
    >
      ⏱️ RECORD ASSOLUTI ROUND 2
    </h3>

    <div style={{ display: "grid", gap: 16 }}>
      {unionStatisticsAbsoluteRecords.map((record) => (
        <div
          key={record.raceNumber}
          style={{
            border: "1px solid rgba(255,255,255,0.15)",
            borderRadius: 12,
            padding: 16,
            background: "rgba(255,255,255,0.025)",
          }}
        >
          <div
            style={{
              color: "#facc15",
              fontSize: 15,
              fontWeight: 900,
              marginBottom: 14,
              paddingBottom: 10,
              borderBottom: "1px solid rgba(250,204,21,0.25)",
            }}
          >
            GARA {record.raceNumber} — {record.circuit.toUpperCase()}
          </div>

          {[
            {
              label: "MIGLIORE QUALIFICA ASSOLUTA",
              color: "#facc15",
              result: record.bestQuali,
            },
            {
              label: "GIRO VELOCE ASSOLUTO",
              color: "#b67cff",
              result: record.bestFastestLap,
            },
          ].map((item, index) => (
            <div
              key={item.label}
              style={{
                paddingTop: index === 1 ? 14 : 0,
                marginTop: index === 1 ? 14 : 0,
                borderTop:
                  index === 1
                    ? "1px solid rgba(255,255,255,0.10)"
                    : "none",
              }}
            >
              <div
                style={{
                  color: item.color,
                  fontSize: 12,
                  fontWeight: 900,
                  marginBottom: 8,
                }}
              >
                ★ {item.label}
              </div>

              {item.result ? (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 12,
                  }}
                >
                  <div>
                    <div
                      style={{
                        color: "#ffffff",
                        fontSize: 16,
                        fontWeight: 900,
                      }}
                    >
                      {item.result.pilot}
                    </div>

                    <div
                      style={{
                        color: "#38bdf8",
                        fontSize: 12,
                        fontWeight: 700,
                        marginTop: 4,
                      }}
                    >
                      {item.result.team} · {item.result.league}
                    </div>

                    <div
                      style={{
                        color: "#94a3b8",
                        fontSize: 12,
                        marginTop: 4,
                      }}
                    >
                      {item.result.car}
                    </div>
                  </div>

                  <div
                    style={{
                      color: item.color,
                      fontSize: 24,
                      fontWeight: 900,
                      fontFamily: "monospace",
                      whiteSpace: "nowrap",
                      textShadow: `0 0 12px ${item.color}40`,
                    }}
                  >
                    {item.result.time}
                  </div>
                </div>
              ) : (
                <div style={{ color: "#94a3b8", fontSize: 13 }}>
                  Record non disponibile
                </div>
              )}
            </div>
          ))}
        </div>
      ))}
    </div>

    <div
      style={{
        marginTop: 16,
        padding: "12px 14px",
        borderRadius: 10,
        background: "rgba(56,189,248,0.06)",
        border: "1px solid rgba(56,189,248,0.20)",
        color: "#94a3b8",
        fontSize: 12,
        lineHeight: 1.7,
      }}
    >
      <strong style={{ color: "#38bdf8" }}>
        CRITERI DEI RECORD
      </strong>

      <div>
        Migliori tempi assoluti in qualifica e in gara
        per ciascun circuito, considerando tutte le sei leghe.
      </div>

      <div>
        Statistiche riferite alle Gare 1–5, Finali escluse.
      </div>
    </div>
  </div>
)}

{unionStatisticsAbsences && (
  <div
    style={{
      marginTop: 24,
      paddingTop: 20,
      borderTop: "1px solid rgba(255,255,255,0.15)",
    }}
  >
    <h3
      style={{
        color: "#facc15",
        fontSize: 18,
        fontWeight: 900,
        marginBottom: 16,
      }}
    >
      📋 ASSENZE PER TEAM
    </h3>

    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 20,
        marginBottom: 16,
        color: "#94a3b8",
        fontSize: 13,
      }}
    >
      <div>
        Lobby analizzate:{" "}
        <strong>{unionStatisticsAbsences.lobbiesChecked}</strong>
      </div>

      <div>
        Assenze totali:{" "}
        <strong>{unionStatisticsAbsences.totalAbsences}</strong>
      </div>

      <div>
        ASS-G:{" "}
        <strong style={{ color: "#fb923c" }}>
          {unionStatisticsAbsences.totalJustified}
        </strong>
      </div>

      <div>
        ASS-I:{" "}
        <strong style={{ color: "#f87171" }}>
          {unionStatisticsAbsences.totalUnjustified}
        </strong>
      </div>

      <div>
        Team:{" "}
        <strong>{unionStatisticsAbsences.ranking.length}</strong>
      </div>
    </div>

    <div style={{ overflowX: "auto" }}>
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: 13,
        }}
      >
        <thead>
          <tr style={{ color: "#38bdf8" }}>
            <th style={{ padding: 10, textAlign: "left" }}>
              POS.
            </th>
            <th style={{ padding: 10, textAlign: "left" }}>
  TEAM
</th>
<th style={{ padding: 10, textAlign: "center" }}>
  PILOTI
</th>
<th style={{ padding: 10, textAlign: "center" }}>
  ASS-G
</th>
            <th style={{ padding: 10, textAlign: "center" }}>
              ASS-I
            </th>
            <th style={{ padding: 10, textAlign: "right" }}>
              TOT. ASSENZE
            </th>
            <th style={{ padding: 10, textAlign: "right" }}>
              % ASSENZE
            </th>
          </tr>
        </thead>

        <tbody>
          {unionStatisticsAbsences.ranking.map((item, index) => (
            <tr
              key={item.team}
              style={{
                borderTop: "1px solid rgba(255,255,255,0.10)",
              }}
            >
              <td style={{ padding: 10 }}>
                {index + 1}°
              </td>

              <td style={{ padding: 10, fontWeight: 800 }}>
  {item.team}
</td>

<td style={{
  padding: 10,
  textAlign: "center",
  fontWeight: 800,
}}>
  {item.initialPilots}
</td>

              <td style={{
                padding: 10,
                textAlign: "center",
                color: "#fb923c",
                fontWeight: 900,
              }}>
                {item.justified}
              </td>

              <td style={{
                padding: 10,
                textAlign: "center",
                color: "#f87171",
                fontWeight: 900,
              }}>
                {item.unjustified}
              </td>

              <td style={{
                padding: 10,
                textAlign: "right",
                color: "#facc15",
                fontWeight: 900,
              }}>
                {item.absences}
              </td>

              <td style={{
                padding: 10,
                textAlign: "right",
                color: "#38bdf8",
                fontWeight: 900,
              }}>
                {item.percentage.toFixed(2)}%
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    <div
      style={{
        marginTop: 16,
        padding: "12px 14px",
        borderRadius: 10,
        background: "rgba(56,189,248,0.06)",
        border: "1px solid rgba(56,189,248,0.20)",
        color: "#94a3b8",
        fontSize: 12,
        lineHeight: 1.7,
      }}
    >
      <strong style={{ color: "#38bdf8" }}>
        CRITERI DELLA CLASSIFICA
      </strong>

      <div>
        ASS-G: assenze giustificate.
      </div>

      <div>
        ASS-I: assenze ingiustificate.
      </div>

      <div>
        % ASSENZE: rapporto percentuale tra le assenze totali
e il numero di piloti inizialmente iscritti al Round2 Union 2026.
      </div>

      <div>
        Ordinamento per percentuale decrescente.
      </div>

      <div>
        Statistiche riferite alle Gare 1–5, Finali escluse.
      </div>
    </div>

    {unionStatisticsAbsences.unresolvedPilots.length > 0 && (
      <div style={{
        marginTop: 16,
        color: "#fca5a5",
        fontSize: 12,
      }}>
        <strong>
          ⚠️ Assenze senza Team riconosciuto (
          {unionStatisticsAbsences.unresolvedPilots.length})
        </strong>

        {unionStatisticsAbsences.unresolvedPilots.map(
          (item, index) => (
            <div key={index} style={{ padding: "3px 0" }}>
              {item}
            </div>
          )
        )}
      </div>
    )}
  </div>
)}

{unionStatisticsPenalties && (
  <div
    style={{
      marginTop: 24,
      paddingTop: 20,
      borderTop: "1px solid rgba(255,255,255,0.15)",
    }}
  >
    <h3
      style={{
        color: "#facc15",
        fontSize: 18,
        fontWeight: 900,
        marginBottom: 16,
      }}
    >
      ⚠️ PENALITÀ PER TEAM
    </h3>

    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 20,
        marginBottom: 16,
        color: "#94a3b8",
        fontSize: 13,
      }}
    >
      <div>
        Lobby analizzate:{" "}
        <strong>{unionStatisticsPenalties.lobbiesChecked}</strong>
      </div>

      <div>
        Penalità totali:{" "}
        <strong style={{ color: "#f87171" }}>
          {unionStatisticsPenalties.totalPenalties}
        </strong>
      </div>

      <div>
        Team:{" "}
        <strong>{unionStatisticsPenalties.ranking.length}</strong>
      </div>
    </div>

    <div style={{ overflowX: "auto" }}>
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: 13,
        }}
      >
        <thead>
          <tr style={{ color: "#38bdf8" }}>
            <th style={{ padding: 10, textAlign: "left" }}>
              POS.
            </th>

            <th style={{ padding: 10, textAlign: "left" }}>
  TEAM
</th>

<th style={{ padding: 10, textAlign: "right" }}>
  PILOTI
</th>

<th style={{ padding: 10, textAlign: "right" }}>
  PENALITÀ TOTALI
</th>

            <th style={{ padding: 10, textAlign: "right" }}>
              % PENALITÀ
            </th>
          </tr>
        </thead>

        <tbody>
          {unionStatisticsPenalties.ranking.map((item, index) => (
            <tr
              key={item.team}
              style={{
                borderTop: "1px solid rgba(255,255,255,0.10)",
              }}
            >
              <td style={{ padding: 10 }}>
                {index + 1}°
              </td>

              <td style={{ padding: 10, fontWeight: 800 }}>
  {item.team}
</td>

<td style={{ padding: 10, textAlign: "right" }}>
  {item.initialPilots}
</td>

              <td
                style={{
                  padding: 10,
                  textAlign: "right",
                  color: "#f87171",
                  fontWeight: 900,
                }}
              >
                {item.penalties}
              </td>

              <td
                style={{
                  padding: 10,
                  textAlign: "right",
                  color: "#38bdf8",
                  fontWeight: 900,
                }}
              >
                {item.percentage.toFixed(2)}%
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    <div
      style={{
        marginTop: 16,
        padding: "12px 14px",
        borderRadius: 10,
        background: "rgba(56,189,248,0.06)",
        border: "1px solid rgba(56,189,248,0.20)",
        color: "#94a3b8",
        fontSize: 12,
        lineHeight: 1.7,
      }}
    >
      <strong style={{ color: "#38bdf8" }}>
        CRITERI DELLA CLASSIFICA
      </strong>

      <div>
        % PENALITÀ: incidenza percentuale delle penalità
        registrate da ciascun Team sul totale del Round 2.
      </div>

      <div>
        Ordinamento per percentuale decrescente.
      </div>

      <div>
        Statistiche riferite alle Gare 1–5, Finali escluse.
      </div>
    </div>

    {unionStatisticsPenalties.unresolvedPilots.length > 0 && (
      <div
        style={{
          marginTop: 16,
          color: "#fca5a5",
          fontSize: 12,
        }}
      >
        <strong>
          ⚠️ Penalità senza Team riconosciuto (
          {unionStatisticsPenalties.unresolvedPilots.length})
        </strong>

        {unionStatisticsPenalties.unresolvedPilots.map(
          (item, index) => (
            <div key={index} style={{ padding: "3px 0" }}>
              {item}
            </div>
          )
        )}
      </div>
    )}
  </div>
)}

{unionStatisticsWithdrawals && (
  <div
    style={{
      marginTop: 24,
      paddingTop: 20,
      borderTop: "1px solid rgba(255,255,255,0.15)",
    }}
  >
    <h3
      style={{
        color: "#facc15",
        fontSize: 18,
        fontWeight: 900,
        marginBottom: 16,
      }}
    >
      📉 RITIRI PER TEAM
    </h3>

    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 20,
        marginBottom: 16,
        color: "#94a3b8",
        fontSize: 13,
      }}
    >
      <div>
        Iscritti iniziali:{" "}
        <strong>
          {unionStatisticsWithdrawals.totalInitialPilots}
        </strong>
      </div>

      <div>
        Piloti attivi G5:{" "}
        <strong style={{ color: "#86efac" }}>
          {unionStatisticsWithdrawals.totalActivePilots}
        </strong>
      </div>

      <div>
        Ritiri totali:{" "}
        <strong style={{ color: "#f87171" }}>
          {unionStatisticsWithdrawals.totalWithdrawals}
        </strong>
      </div>

      <div>
        Team:{" "}
        <strong>
          {unionStatisticsWithdrawals.ranking.length}
        </strong>
      </div>
    </div>

    <div style={{ overflowX: "auto" }}>
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: 13,
        }}
      >
        <thead>
          <tr style={{ color: "#38bdf8" }}>
            <th style={{ padding: 10, textAlign: "left" }}>
              POS.
            </th>

            <th style={{ padding: 10, textAlign: "left" }}>
              TEAM
            </th>

            <th style={{ padding: 10, textAlign: "right" }}>
              PILOTI G1
            </th>

            <th style={{ padding: 10, textAlign: "right" }}>
              PILOTI G5
            </th>

            <th style={{ padding: 10, textAlign: "right" }}>
              RITIRI
            </th>

            <th style={{ padding: 10, textAlign: "right" }}>
              % RITIRI
            </th>
          </tr>
        </thead>

        <tbody>
          {unionStatisticsWithdrawals.ranking.map(
            (item, index) => (
              <tr
                key={item.team}
                style={{
                  borderTop:
                    "1px solid rgba(255,255,255,0.10)",
                }}
              >
                <td style={{ padding: 10 }}>
                  {index + 1}°
                </td>

                <td style={{ padding: 10, fontWeight: 800 }}>
                  {item.team}
                </td>

                <td style={{ padding: 10, textAlign: "right" }}>
                  {item.initialPilots}
                </td>

                <td style={{ padding: 10, textAlign: "right" }}>
                  {item.activePilots}
                </td>

                <td
                  style={{
                    padding: 10,
                    textAlign: "right",
                    color:
                      item.withdrawals === 0
                        ? "#86efac"
                        : "#f87171",
                    fontWeight: 900,
                  }}
                >
                  {item.withdrawals}
                </td>

                <td
                  style={{
                    padding: 10,
                    textAlign: "right",
                    color: "#38bdf8",
                    fontWeight: 900,
                  }}
                >
                  {item.percentage.toFixed(2)}%
                </td>
              </tr>
            )
          )}
        </tbody>
      </table>
    </div>

    <div
      style={{
        marginTop: 16,
        padding: "12px 14px",
        borderRadius: 10,
        background: "rgba(56,189,248,0.06)",
        border: "1px solid rgba(56,189,248,0.20)",
        color: "#94a3b8",
        fontSize: 12,
        lineHeight: 1.7,
      }}
    >
      <strong style={{ color: "#38bdf8" }}>
        CRITERI DELLA CLASSIFICA
      </strong>

      <div>
        RITIRI: differenza tra il numero di piloti
        inizialmente iscritti e quelli ancora attivi
        a Gara 5.
      </div>

      <div>
        % RITIRI: incidenza percentuale dei ritiri
        di ciascun Team sul numero dei propri
        piloti inizialmente iscritti al Round 2.
      </div>

      <div>
        Ordinamento per percentuale decrescente.
      </div>

      <div>
        Statistiche riferite alle Gare 1–5, Finali escluse.
      </div>
    </div>

    {unionStatisticsWithdrawals.unresolvedPilots.length > 0 && (
      <div
        style={{
          marginTop: 16,
          color: "#fca5a5",
          fontSize: 12,
        }}
      >
        <strong>
          ⚠️ Piloti senza Team riconosciuto (
          {unionStatisticsWithdrawals.unresolvedPilots.length})
        </strong>

        {unionStatisticsWithdrawals.unresolvedPilots.map(
          (item, index) => (
            <div key={index} style={{ padding: "3px 0" }}>
              {item}
            </div>
          )
        )}
      </div>
    )}

    {(unionStatisticsWithdrawals.ranking.some(
      (item) => item.withdrawals < 0
    ) ||
      unionStatisticsWithdrawals.ranking.reduce(
        (sum, item) => sum + item.withdrawals,
        0
      ) !== unionStatisticsWithdrawals.totalWithdrawals) && (
      <div
        style={{
          marginTop: 16,
          color: "#fca5a5",
          fontSize: 12,
          fontWeight: 800,
        }}
      >
        ⚠️ Conteggio ritiri per Team da verificare.
      </div>
    )}
  </div>
)}

{unionStatisticsBackup &&
  unionStatisticsPodiums &&
  unionStatisticsPoles &&
  unionStatisticsFastestLaps &&
  unionStatisticsCarUsage &&
  unionStatisticsAbsoluteRecords &&
  unionStatisticsAbsences &&
  unionStatisticsPenalties &&
  unionStatisticsWithdrawals && (
  <div style={{ marginTop: 18, marginBottom: 18 }}>
    <button
      type="button"
            onClick={async () => {
        if (!unionStatisticsBackup) return

        const saved = await downloadUnionStatisticsFinal(
          unionStatisticsBackup,
          unionStatisticsTeamOverrides
        )

        if (saved) {
          setUnionStatisticsFinalized(true)
        }
      }}
      style={{
        width: "100%",
        padding: "13px 16px",
        borderRadius: 10,
        border: "1px solid rgba(34,197,94,0.55)",
        background: "rgba(34,197,94,0.18)",
        color: "#ffffff",
        fontSize: 14,
        fontWeight: 900,
        cursor: "pointer",
                opacity: 1,
      }}
    >
      💾 SALVA STATISTICHE DEFINITIVE
    </button>

    {unionStatisticsFinalized && (
      <div
        style={{
          marginTop: 10,
          color: "#86efac",
          fontWeight: 800,
          textAlign: "center",
        }}
      >
        ✓ STATISTICHE DEFINITIVE — JSON GENERATO
      </div>
    )}
  </div>
)}



  </div>
)}
    </div>
  </div>
)}

      <div style={{ maxWidth: 1600, margin: "0 auto" }}>
  <div ref={appHeaderExportRef}>
    <AppHeader />
  </div>


<div
  style={{
    display: "flex",
    justifyContent: "flex-end",
    gap: 12,
    marginTop: 12,
    marginBottom: 4,
  }}
>
  <button
    type="button"
    onClick={() => setUnionFinalistsManagerOpen(true)}
    style={{
      padding: "11px 18px",
      borderRadius: 12,
      border: "1px solid rgba(250,204,21,0.6)",
      background: "rgba(250,204,21,0.12)",
      color: "#facc15",
      fontSize: 13,
      fontWeight: 900,
      letterSpacing: 0.5,
      cursor: "pointer",
    }}
  >
    🏁 GESTIONE FINALISTI
  </button>

<button
  type="button"
  onClick={() => setUnionStatisticsManagerOpen(true)}
  style={{
    padding: "11px 18px",
    borderRadius: 12,
    border: "1px solid rgba(56,189,248,0.6)",
    background: "rgba(56,189,248,0.12)",
    color: "#38bdf8",
    fontSize: 13,
    fontWeight: 900,
    letterSpacing: 0.5,
    cursor: "pointer",
  }}
>
  📊 GESTIONE STATISTICHE
</button>
</div>

        <div
          style={{
            marginTop: 14,
            borderRadius: 20,
            border: "1px solid rgba(255,255,255,0.12)",
            background: "rgba(255,255,255,0.05)",
            boxShadow: "0 10px 40px rgba(0,0,0,0.35)",
            overflow: "hidden",
          }}
        >
          <div style={{ padding: 18, borderBottom: "1px solid rgba(255,255,255,0.10)" }}>
  <div
    style={{
      display: "flex",
      justifyContent: "space-between",
      gap: 14,
      flexWrap: "wrap",
      alignItems: "center",
    }}
  >
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center" }}>
      <HeaderBadge label="WINNER" value={winner} variant="silver" />

      <Separator />

      <HeaderBadge label="POLE (QUALIFICA)" value={bestQuali} variant="gold" />

      <Separator />

      <HeaderBadge label="BEST LAP (GARA)" value={bestRaceLap} variant="violet" />

      {showMeta && (
        <>
          <Separator />
          <HeaderBadge label="RANK" value={effectiveLega} variant="gold" />
        </>
      )}

      {showMeta && (
        <>
          <Separator />
          <HeaderBadge label="GARA" value={normalizedGaraForOutput} variant="violet" />
        </>
      )}

      {showLobby && (
        <>
          <Separator />
          <HeaderBadge label="LOBBY" value={unionMeta.lobby} variant="gold" />
        </>
      )}
    </div>

    <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
  <select
    value={unionFinalsMode ? "finals" : String(currentRace)}
    onChange={(e) => {
  const value = e.target.value
  const nextFinalsMode = value === "finals"
  const nextRace = nextFinalsMode ? currentRace : Number(value)

  if (
    nextFinalsMode === unionFinalsMode &&
    nextRace === currentRace
  ) return

  if (
    hasUnsavedLobbyChanges() &&
    !window.confirm(
      "ATTENZIONE: MODIFICHE NON SALVATE!\n\n" +
      "Stai per cambiare gara o modalità.\n" +
      "Le modifiche non salvate andranno perse.\n\n" +
      "OK = PROSEGUI SENZA SALVARE\n" +
      "ANNULLA = RIMANI QUI"
    )
  ) return

  setUnionFinalsMode(nextFinalsMode)

  if (!nextFinalsMode) {
    setCurrentRace(nextRace)
  }
}}
    style={{
  padding: "8px 10px",                 // ⬅️ leggermente più compatto
  borderRadius: 10,
  border: "1px solid rgba(255,255,255,0.14)",
  background: "rgba(0,0,0,0.18)",
  color: "white",
  fontWeight: 900,
  fontSize: 12,
  textTransform: "uppercase",
  letterSpacing: 0.4,
  cursor: "pointer",

  width: "auto",                       // 🔥 NON full width
  minWidth: 110,                       // 🔥 base compatta
  maxWidth: 150,                       // 🔥 blocca allungamento
  flexShrink: 0,                       // 🔥 IMPORTANTISSIMO
}}
  >
    {RACE_OPTIONS.map((race) => (
      <option
        key={race.value}
        value={race.value}
        style={{ background: "#11151d", color: "white" }}
      >
        {race.label}
      </option>
        ))}
    <option value="finals" style={{ background: "#11151d", color: "white" }}>
      FINALE
    </option>
  </select>
</div>
  </div>

  {showReq && (
    <div style={{ marginTop: 10, fontSize: 13, opacity: 0.82, lineHeight: 1.45 }}>
      <div>
        Minimo richiesto: <b>Qualifica 1–8</b> e <b>Gara 1–8</b>. Gli screen <b>9–N</b> sono opzionali.
      </div>
      <div style={{ marginTop: 8, opacity: 0.85 }}>
        <b>Nota CSV:</b> la tabella resta in formato visuale GT7, mentre il CSV scaricato è in formato compatibile con il tuo sheet.
      </div>
      <div style={{ marginTop: 8, opacity: 0.85 }}>
        <b>Penalità DG:</b> applicabili ai piloti con tempo gara numerico. Per i doppiati inserisci manualmente il gap finale dal leader.
      </div>
    </div>
  )}
</div>

          <div style={{ padding: 18, display: "grid", gap: 16 }}>
  <div
    style={{
      borderRadius: 16,
      border: "1px solid rgba(255,255,255,0.10)",
      background: "rgba(0,0,0,0.18)",
      padding: 14,
      display: "grid",
      gap: 12,
      boxShadow: "0 10px 30px rgba(0,0,0,0.20)",
    }}
  >
    <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
      <div style={{ fontWeight: 900, opacity: 0.95 }}>Caricamento immagini</div>

      <div
  style={{
    display: "grid",
    gap: 10,
    justifyItems: "end",
  }}
>
  <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
  <label
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 10,
      padding: "10px 12px",
      borderRadius: 14,
      border: "1px solid rgba(255,255,255,0.12)",
      background: showTable ? "rgba(255,215,0,0.12)" : "rgba(255,255,255,0.06)",
      color: "white",
      cursor: "pointer",
      fontWeight: 800,
      letterSpacing: 0.3,
      fontSize: 12,
      userSelect: "none",
    }}
  >
    <input
      type="checkbox"
      checked={showTable}
      onChange={(e) => setShowTable(e.target.checked)}
      style={{ transform: "scale(1.1)" }}
    />
    Mostra anteprima a colonne
  </label>

  <label
    style={{
  display: "none",
  alignItems: "center",
      gap: 10,
      padding: "10px 12px",
      borderRadius: 14,
      border: "1px solid rgba(255,255,255,0.12)",
      background: prtMode ? "rgba(160,90,255,0.16)" : "rgba(255,255,255,0.06)",
      color: "white",
      cursor: "pointer",
      fontWeight: 800,
      letterSpacing: 0.3,
      fontSize: 12,
      userSelect: "none",
    }}
  >
    <input
      type="checkbox"
      checked={prtMode}
      onChange={(e) => {
        const checked = e.target.checked
        setPrtMode(checked)
        if (checked) setUnionMode(false)
        if (!checked && !unionMode) setUnionMode(true)
      }}
      style={{ transform: "scale(1.1)" }}
    />
    Modalità PRT
  </label>
</div>
</div>
</div>

    <input
      ref={fileInputRef}
      type="file"
      accept="image/*"
      multiple
      onChange={(e) => setFiles(Array.from(e.target.files || []))}
      style={{ display: "none" }}
    />

    <input
  ref={backupInputRef}
  type="file"
  accept=".json,application/json"
  onChange={(e) => {
    const file = e.target.files?.[0]
    if (!file) return
    importChampionshipBackup(file)
    e.currentTarget.value = ""
  }}
  style={{ display: "none" }}
/>

<input
  ref={htmlFilesInputRef}
  type="file"
  accept=".html,text/html"
  multiple
  onChange={async (e) => {
    const picked = e.target.files
    if (!picked || picked.length === 0) return
    await importLeagueHtmlFiles(picked)
    e.currentTarget.value = ""
  }}
  style={{ display: "none" }}
/>

    <div
  style={{
    display: "flex",
    justifyContent: "space-between",
    gap: 12,
    flexWrap: "wrap",
    alignItems: "center",
  }}
>
  <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
    <button
      onClick={() => fileInputRef.current?.click()}
      style={{
        padding: "12px 16px",
        borderRadius: 14,
        border: "1px solid rgba(255,215,0,0.35)",
        background: "linear-gradient(180deg, rgba(255,215,0,0.18), rgba(0,0,0,0.10))",
        color: "white",
        fontWeight: 900,
        letterSpacing: 0.6,
        textTransform: "uppercase",
        cursor: "pointer",
        boxShadow: "0 0 24px rgba(255,215,0,0.12)",
        whiteSpace: "nowrap",
      }}
    >
      Sfoglia file
    </button>

    <div style={{ fontSize: 12, opacity: 0.8 }}>
      Carica 2–4 immagini (Qualifica + Gara). Ordine consigliato: Quali 1–8, Quali 9–N, Gara 1–8, Gara 9–N
      <span style={{ opacity: 0 }}>.</span>
    </div>
  </div>

  <div
    style={{
      display: "grid",
      gridTemplateColumns: "repeat(2, 240px)",
      gap: 10,
      justifyContent: "end",
    }}
  >
    <button
      onClick={exportChampionshipBackup}
      style={{
        width: "100%",
        height: 42,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 14,
        border: "1px solid rgba(96,165,250,0.30)",
        background: "rgba(96,165,250,0.16)",
        color: "white",
        cursor: "pointer",
        fontWeight: 800,
        letterSpacing: 0.3,
        fontSize: 12,
        textTransform: "uppercase",
        userSelect: "none",
        whiteSpace: "nowrap",
      }}
    >
      Esporta backup completo
    </button>

    <button
      onClick={() => backupInputRef.current?.click()}
      style={{
        width: "100%",
        height: 42,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 14,
        border: "1px solid rgba(168,85,247,0.30)",
        background: "rgba(168,85,247,0.16)",
        color: "white",
        cursor: "pointer",
        fontWeight: 800,
        letterSpacing: 0.3,
        fontSize: 12,
        textTransform: "uppercase",
        userSelect: "none",
        whiteSpace: "nowrap",
      }}
    >
      Importa backup completo
    </button>
  </div>
</div>

    {files.length > 0 && (
  <div
    style={{
      fontSize: 12,
      opacity: 0.88,
      borderRadius: 12,
      border: "1px solid rgba(255,255,255,0.08)",
      background: "rgba(255,255,255,0.03)",
      padding: "10px 12px",
    }}
  >
    <b>{files.length}</b> file selezionati
    <div style={{ marginTop: 6, display: "grid", gap: 2 }}>
      {files.slice(0, 8).map((f) => (
        <div key={f.name} style={{ opacity: 0.86 }}>
          • {f.name}
        </div>
      ))}
      {files.length > 8 && <div style={{ opacity: 0.75 }}>• ... +{files.length - 8}</div>}
    </div>
  </div>
)}
</div>

<div
  style={{
    borderRadius: 16,
    border: "1px solid rgba(255,255,255,0.10)",
    background: "rgba(0,0,0,0.18)",
    padding: 14,
    display: "grid",
    gap: 12,
    boxShadow: "0 10px 30px rgba(0,0,0,0.20)",
  }}
>
  <div style={{ fontWeight: 900, opacity: 0.95 }}>
  Genera Estrazione tabella
</div>

<label
  style={{
    display: "inline-flex",
    alignItems: "center",
    gap: 10,
    width: "fit-content",
    padding: "10px 12px",
    borderRadius: 14,
    border: shortLobbyMode
      ? "1px solid rgba(34,197,94,0.45)"
      : "1px solid rgba(255,255,255,0.12)",
    background: shortLobbyMode
      ? "rgba(34,197,94,0.14)"
      : "rgba(255,255,255,0.05)",
    color: "white",
    cursor: "pointer",
    fontWeight: 800,
    letterSpacing: 0.3,
    fontSize: 12,
    userSelect: "none",
  }}
>
  <input
    type="checkbox"
    checked={shortLobbyMode}
    onChange={(e) => setShortLobbyMode(e.target.checked)}
    style={{ transform: "scale(1.1)" }}
  />

  Modalità lobby corta — 8 piloti o meno
</label>

<div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
    <button
  onClick={handleGenerateExtractionClick}
      disabled={loading || !canRun}
      style={{
        padding: "12px 16px",
        borderRadius: 14,
        border: "1px solid rgba(255,255,255,0.18)",
        background: loading
          ? "rgba(255,255,255,0.08)"
          : !canRun
            ? "rgba(255,255,255,0.04)"
            : "rgba(255,215,0,0.18)",
        opacity: loading || !canRun ? 0.6 : 1,
        color: "white",
        fontWeight: 900,
        letterSpacing: 0.6,
        cursor: loading || !canRun ? "not-allowed" : "pointer",
        boxShadow: loading || !canRun ? "none" : "0 0 22px rgba(255,215,0,0.12)",
        textTransform: "uppercase",
      }}
    >
      {loading ? "Elaborazione..." : "Genera Estrazione tabella"}
    </button>

    
<button
  onClick={() => {
    setManualImportJson("")
    setManualImportError("")
    setShowManualImportModal(true)
  }}
  disabled={loading}
  style={{
    padding: "12px 16px",
    borderRadius: 14,
    border: "1px solid rgba(64,224,208,0.45)",
    background: "rgba(64,224,208,0.14)",
    color: "white",
    fontWeight: 900,
    letterSpacing: 0.5,
    cursor: loading ? "not-allowed" : "pointer",
    opacity: loading ? 0.5 : 1,
    textTransform: "uppercase",
    fontSize: 12,
  }}
>
  IMPORTA LOBBY DA JSON
</button>

    
    <button
      onClick={resetAll}
      style={{
        padding: "12px 14px",
        borderRadius: 14,
        border: "1px solid rgba(255,255,255,0.12)",
        background: "rgba(255,255,255,0.06)",
        color: "white",
        cursor: "pointer",
        opacity: 0.9,
        textTransform: "uppercase",
        fontWeight: 900,
        letterSpacing: 0.4,
        fontSize: 12,
      }}
    >
      Reset
    </button>

    {!canRun && (
  <div style={{ fontSize: 12, opacity: 0.75 }}>
    Seleziona almeno 2 immagini (Quali + Gara).
  </div>
)}
</div>

<div
  style={{
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(255,255,255,0.03)",
    padding: "10px 12px",
    display: "grid",
    gap: 10,
  }}
>
  <div
    style={{
      display: "flex",
      justifyContent: "space-between",
      gap: 10,
      flexWrap: "wrap",
      alignItems: "center",
    }}
  >
    <div style={{ fontSize: 12, opacity: 0.82, fontWeight: 900, textTransform: "uppercase" }}>
      
Lega selezionata • {unionFinalsMode ? "FINALI Round2 Union 2026" : `Gara ${currentRace}`}

    </div>

    <div style={{ fontSize: 12, opacity: 0.72 }}>
  {savedLeagueStatus[selectedLeague]
    ? `${selectedLeague} completato`
    : `${selectedLeague} non completato`}
</div>
  </div>

  <div style={{ display: "grid", gap: 14 }}>
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
        gap: 12,
        marginTop: 2,
      }}
    >
      {CHAMPIONSHIP_LEAGUES.map((league) => {
  const isActive = selectedLeague === league
    const isSaved = unionFinalsMode
    ? !!championshipState.finals?.[league]
    : savedLeagueStatus[league]

    const leagueLobbies = unionFinalsMode
    ? []
    : UNION_LOBBIES_BY_RANK[league].filter(
        (lobby) => !isLobbyClosedForRace(lobby, currentRace)
      )

  const incompleteLobbyCount = leagueLobbies.filter(
  (lobby) => isLobbyIncomplete(lobby, currentRace)
).length

const savedLobbyCount = leagueLobbies.filter(
  (lobby) =>
    !!currentRaceSnapshot[league]?.[lobby] &&
    !isLobbyIncomplete(lobby, currentRace)
).length

  return (
    <button
      key={league}
      onClick={() => handleSelectLeague(league)}
      style={{
        padding: "12px 10px",
        borderRadius: 12,
        border: isSaved
          ? isActive
            ? "1px solid rgba(255,215,0,0.45)"
            : "1px solid rgba(34,197,94,0.35)"
          : isActive
            ? "1px solid rgba(255,215,0,0.35)"
            : "1px solid rgba(255,255,255,0.08)",
        background: isSaved
          ? isActive
            ? "linear-gradient(180deg, rgba(255,215,0,0.16), rgba(34,197,94,0.10))"
            : "rgba(34,197,94,0.14)"
          : isActive
            ? "rgba(255,215,0,0.12)"
            : "rgba(255,255,255,0.03)",
        color: "white",
        cursor: "pointer",
        opacity: 1,
        fontWeight: 900,
        fontSize: 12,
        letterSpacing: 0.4,
        textTransform: "uppercase",
        boxShadow: isActive
          ? "0 0 18px rgba(255,215,0,0.10)"
          : isSaved
            ? "0 0 18px rgba(34,197,94,0.10)"
            : "none",
      }}
      title={isSaved ? `Apri ${league}` : `${league} non ancora salvata`}
    >
      <span
  style={{
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    whiteSpace: "nowrap",
  }}
>
  <span>
    {league} {isSaved ? "✅" : isActive ? "•" : ""}
  </span>

  <span
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 3,
      height: 14,
    }}
  >
    {leagueLobbies.map((lobby, index) => (
      <span
        key={lobby}
        style={{
          display: "block",
          width: 3,
          height: 12,
          borderRadius: 1,
          background:
  isLobbyIncomplete(lobby, currentRace)
    ? "#f97316"
    : currentRaceSnapshot[league]?.[lobby]
      ? "#39ff88"
      : "rgba(255,255,255,0.20)",
boxShadow:
  isLobbyIncomplete(lobby, currentRace)
    ? "0 0 6px rgba(249,115,22,0.95), 0 0 10px rgba(249,115,22,0.45)"
    : currentRaceSnapshot[league]?.[lobby]
      ? "0 0 6px rgba(57,255,136,0.95), 0 0 10px rgba(57,255,136,0.45)"
      : "none",
        }}
      />
    ))}
  </span>
</span>
    </button>
  )
})}
    </div>
                <div style={{ display: unionFinalsMode ? "none" : "grid", gap: 8 }}>
      <div
        style={{
          fontSize: 11,
          opacity: 0.72,
          fontWeight: 900,
          textTransform: "uppercase",
          letterSpacing: 0.35,
        }}
      >
        Lobby {selectedLeague}
      </div>

      <div
  style={{
    display: "grid",
    gridTemplateColumns: "repeat(6, minmax(0, 1fr))",
    gap: 10,
  }}
>
  {UNION_LOBBIES_BY_RANK[selectedLeague].map((lobby) => {
    const isActiveLobby = selectedLobby === lobby
    const isClosedLobby = isLobbyClosedForRace(lobby, currentRace)
    const lobbyState = currentRaceSnapshot[selectedLeague]
    const isSavedLobby = !!lobbyState?.[lobby]
    const isIncompleteLobby = isLobbyIncomplete(lobby, currentRace)

    return (
  <button
    key={lobby}
    disabled={unionFinalsMode}
    onClick={() => {
  if (lobby === selectedLobby) return

  if (isLobbyClosedForRace(lobby, currentRace)) {
    return
  }

  if (
    hasUnsavedLobbyChanges() &&
    !window.confirm(
  "ATTENZIONE: MODIFICHE NON SALVATE!\n\n" +
  "Sei sicuro di voler uscire da questa lobby?\n" +
  "Le modifiche non salvate andranno perse.\n\n" +
  "OK = ESCI SENZA SALVARE\n" +
  "ANNULLA = RIMANI NELLA LOBBY"
)
  ) {
    return
  }

  setSelectedLobby(lobby)

          if (isSavedLobby) {
            reopenSavedLeague(selectedLeague, lobby)
            return
          }

          clearCurrentWorkbench(false)

          setUnionMeta((prev) => ({
            ...prev,
            lobby,
            lega: selectedLeague,
          }))

          setManualLegaOverride(selectedLeague)
        }}
        style={{
          padding: "10px 8px",
          borderRadius: 10,
          border: isIncompleteLobby
  ? "1px solid rgba(249,115,22,0.85)"
  : isSavedLobby
    ? isActiveLobby
      ? "1px solid rgba(255,215,0,0.45)"
      : "1px solid rgba(34,197,94,0.35)"
    : isActiveLobby
      ? "1px solid rgba(255,215,0,0.35)"
      : "1px solid rgba(255,255,255,0.08)",

background: isIncompleteLobby
  ? "rgba(249,115,22,0.25)"
  : isSavedLobby
    ? isActiveLobby
      ? "linear-gradient(180deg, rgba(255,215,0,0.16), rgba(34,197,94,0.10))"
      : "rgba(34,197,94,0.14)"
    : isActiveLobby
      ? "rgba(255,215,0,0.12)"
      : "rgba(255,255,255,0.03)",
          color: "white",
          cursor: "pointer",
          fontWeight: 900,
          fontSize: 11,
          letterSpacing: 0.35,
          textTransform: "uppercase",
        }}
      >
        {lobby} {isIncompleteLobby ? "⚠️" : isClosedLobby ? "🔒" : isSavedLobby ? "✅" : isActiveLobby ? "•" : ""}
      </button>
    )
  })}
</div>

<div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 10, marginTop: 10 }}>
  <button
    type="button"
    onClick={toggleIncompleteLobby}
    style={{
      padding: "9px 16px",
      borderRadius: 10,
      border: "1px solid #f59e0b",
      background: isLobbyIncomplete(selectedLobby, currentRace)
        ? "rgba(245,158,11,0.28)"
        : "rgba(245,158,11,0.08)",
      color: "#fbbf24",
      fontSize: 12,
      fontWeight: 800,
      letterSpacing: 0.4,
      cursor: "pointer",
    }}
  >
    ⚠️ {isLobbyIncomplete(selectedLobby, currentRace)
      ? "RIMUOVI SEGNALAZIONE"
      : "LOBBY INCOMPLETA"}
  </button>
  {isLobbyClosedForRace(selectedLobby, currentRace) ? (
    <button
      type="button"
      onClick={reopenSelectedLobby}
      style={{
        padding: "9px 16px",
        borderRadius: 10,
        border: "1px solid #15803d",
        background: "#052e16",
        color: "#86efac",
        fontSize: 12,
        fontWeight: 800,
        letterSpacing: 0.4,
        boxShadow: "none",
        textShadow: "none",
        cursor: "pointer",
      }}
    >
      🔓 RIAPRI LOBBY {selectedLobby}
    </button>
  ) : (
    <button
      type="button"
      onClick={closeSelectedLobby}
      style={{
        padding: "9px 16px",
        borderRadius: 10,
        border: "1px solid #7f1d1d",
        background: "#2a1014",
        color: "#fca5a5",
        fontSize: 12,
        fontWeight: 800,
        letterSpacing: 0.4,
        boxShadow: "none",
        textShadow: "none",
        cursor: "pointer",
      }}
    >
      🔒 CHIUDI LOBBY {selectedLobby}
    </button>
  )}
</div>
</div>
        <div
      style={{
        display: "grid",
        gap: 8,
        padding: 12,
        borderRadius: 12,
        border: "1px solid rgba(255,215,0,0.18)",
        background: "rgba(255,255,255,0.025)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <div>
          <div
            style={{
              fontSize: 11,
              fontWeight: 900,
              letterSpacing: 0.4,
              textTransform: "uppercase",
            }}
          >
            Piloti previsti in questa Lobby
          </div>

          <div
            style={{
              marginTop: 3,
              fontSize: 10,
              opacity: 0.6,
            }}
          >
            Gara {currentRace} · {selectedLeague} · {selectedLobby}
          </div>
        </div>

        <div
          style={{
            fontSize: 11,
            fontWeight: 900,
            opacity: 0.75,
          }}
        >
          {expectedLobbyDrivers.length} piloti
        </div>
      </div>

      <textarea
        value={expectedLobbyDriversDraft}
        onChange={(e) => setExpectedLobbyDriversDraft(e.target.value)}
        placeholder={"Incolla un ID GT7 per riga...\nEsempio:\nPilota_01\nPilota_02\nPilota_03"}
        rows={6}
        style={{
          width: "100%",
          resize: "vertical",
          minHeight: 120,
          padding: "10px 12px",
          borderRadius: 10,
          border: "1px solid rgba(255,255,255,0.10)",
          background: "rgba(0,0,0,0.22)",
          color: "white",
          fontSize: 12,
          lineHeight: 1.5,
          boxSizing: "border-box",
          outline: "none",
        }}
      />
    </div>
    <div
      style={{
        height: 1,
        background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.12), transparent)",
        margin: "6px 0 2px 0",
      }}
    />

    <button
  onClick={saveExpectedLobbyDrivers}
  disabled={!expectedLobbyDriversDraft.trim()}
  style={{
    justifySelf: "start",
    padding: "8px 12px",
    borderRadius: 10,
    border:
      expectedLobbyDrivers.length > 0
        ? "1px solid rgba(34,197,94,0.75)"
        : "1px solid rgba(34,197,94,0.30)",
    background:
      expectedLobbyDrivers.length > 0
        ? "rgba(34,197,94,0.30)"
        : expectedLobbyDriversDraft.trim()
          ? "rgba(34,197,94,0.16)"
          : "rgba(255,255,255,0.06)",
    color: "white",
    cursor: expectedLobbyDriversDraft.trim()
      ? "pointer"
      : "not-allowed",
    fontWeight: 900,
    fontSize: 11,
    letterSpacing: 0.35,
    textTransform: "uppercase",
  }}
>
  {expectedLobbyDrivers.length > 0
    ? "✓ Piloti previsti salvati"
    : "Salva piloti previsti"}
</button>

{expectedLobbyDrivers.length > 0 && (
  <button
    onClick={resetExpectedLobbyDrivers}
    style={{
      justifySelf: "start",
      padding: "8px 12px",
      borderRadius: 10,
      border: "1px solid rgba(239,68,68,0.55)",
      background: "rgba(239,68,68,0.14)",
      color: "white",
      cursor: "pointer",
      fontWeight: 900,
      fontSize: 11,
      letterSpacing: 0.35,
      textTransform: "uppercase",
    }}
  >
    Reset piloti lobby
  </button>
)}
    
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
        gap: 10,
        alignItems: "stretch",
      }}
    >
      <div />

      <button
        onClick={openConfirmSaveLeagueModal}
        disabled={finalRows.length === 0}
        style={{
          width: "100%",
          padding: "10px 10px",
          borderRadius: 12,
          border: "1px solid rgba(34,197,94,0.30)",
          background: finalRows.length === 0 ? "rgba(255,255,255,0.06)" : "rgba(34,197,94,0.16)",
          color: "white",
          cursor: finalRows.length === 0 ? "not-allowed" : "pointer",
          fontWeight: 900,
          letterSpacing: 0.35,
          textTransform: "uppercase",
          fontSize: 11,
          boxSizing: "border-box",
        }}
      >
        {savedLeagueInCurrentRace ? "Sovrascrivi lega" : "Salva lobby"}
      </button>

      <button
        onClick={resetCurrentLeagueInRace}
        disabled={!savedLeagueInCurrentRace}
        style={{
          width: "100%",
          padding: "10px 10px",
          borderRadius: 12,
          border: "1px solid rgba(245,158,11,0.30)",
          background: !savedLeagueInCurrentRace ? "rgba(255,255,255,0.06)" : "rgba(245,158,11,0.16)",
          color: "white",
          cursor: !savedLeagueInCurrentRace ? "not-allowed" : "pointer",
          fontWeight: 900,
          letterSpacing: 0.35,
          textTransform: "uppercase",
          fontSize: 11,
          boxSizing: "border-box",
        }}
      >
        Reset lobby
      </button>

      <button
        onClick={() => setShowConfirmResetRaceModal(true)}
        disabled={!isCurrentRaceComplete && !CHAMPIONSHIP_LEAGUES.some((league) => savedLeagueStatus[league])}
        style={{
          width: "100%",
          padding: "10px 10px",
          borderRadius: 12,
          border: "1px solid rgba(245,158,11,0.30)",
          background:
            !isCurrentRaceComplete && !CHAMPIONSHIP_LEAGUES.some((league) => savedLeagueStatus[league])
              ? "rgba(255,255,255,0.06)"
              : "rgba(245,158,11,0.16)",
          color: "white",
          cursor:
            !isCurrentRaceComplete && !CHAMPIONSHIP_LEAGUES.some((league) => savedLeagueStatus[league])
              ? "not-allowed"
              : "pointer",
          fontWeight: 900,
          letterSpacing: 0.35,
          textTransform: "uppercase",
          fontSize: 11,
          boxSizing: "border-box",
        }}
      >
        Reset gara
      </button>

      <div />
    </div>
  </div>
</div>

{finalRows.length > 0 && (
  <div style={{ display: "grid", gap: 12 }}>
    <div
      style={{
        borderRadius: 16,
        padding: 12,
        ...overallBoxStyle(matchSummary.overallStatus),
        boxShadow: "0 10px 30px rgba(0,0,0,0.22)",
        display: "grid",
        gap: 10,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div style={{ fontSize: 18, fontWeight: 900, letterSpacing: 0.2 }}>
          {matchSummary.overallStatus === "ok"
            ? "✅ MATCH 100%"
            : matchSummary.overallStatus === "warn"
              ? "⚠️ DA CONTROLLARE"
              : "❌ ERRORE REALE"}
        </div>

        <div style={{ fontSize: 14, fontWeight: 900 }}>
          Match esatto al {matchSummary.percentage}%
        </div>
      </div>

      <div
        style={{
          position: "relative",
          display: "grid",
          gridTemplateColumns: unionMode
            ? "repeat(9, minmax(0, 1fr))"
            : "repeat(8, minmax(0, 1fr))",
          gap: 8,
          padding: "8px 10px",
          overflow: "hidden",
          borderRadius: 14,
          border: "1px solid rgba(255,255,255,0.10)",
          background: "rgba(0,0,0,0.20)",
          boxShadow: "0 0 24px rgba(255,215,0,0.06)",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 14,
            background:
              "linear-gradient(90deg, transparent, rgba(255,215,0,0.18), transparent)",
            opacity: 0.35,
            animation: "unionLoadShine 4s linear infinite",
            pointerEvents: "none",
          }}
        />

        {[
          ["#", matchSummary.fields.posizione],
          ["Pilota", matchSummary.fields.pilota],
          ["Auto", matchSummary.fields.auto],
          ["Distacchi", matchSummary.fields.distacchi],
          ["PP", matchSummary.fields.pp],
          ["GV", matchSummary.fields.gv],
          ["Gara", matchSummary.fields.gara],
          ["Rank", matchSummary.fields.lega],
          ...(unionMode
            ? ([["Lobby", matchSummary.fields.lobby]] as [string, MatchFieldStatus][])
            : []),
        ].map(([label, status]) => (
          <div
            key={label}
            style={{
              position: "relative",
              zIndex: 1,
              borderRadius: 10,
              padding: "8px 10px",
              fontSize: 12,
              fontWeight: 800,
              letterSpacing: 0.3,
              whiteSpace: "nowrap",
              textAlign: "center",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              backdropFilter: "blur(6px)",
              ...matchCellStyle(status as MatchFieldStatus),
            }}
          >
            {label} {statusBadge(status as MatchFieldStatus)}
          </div>
        ))}
      </div>

        {matchSummary.notes.length > 0 && (
          <div
            style={{
              fontSize: 11,
              opacity: 0.9,
              lineHeight: 1.4,
            }}
          >
            <b>Note:</b>
            <ul style={{ margin: "6px 0 0 18px", padding: 0 }}>
              {matchSummary.notes.map((note, idx) => (
                <li key={`${note}-${idx}`}>{note}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <button
          onClick={() => openExportModal("png")}
          disabled={exporting}
          style={{
            padding: "12px 16px",
            borderRadius: 14,
            border: "1px solid rgba(255,255,255,0.16)",
            background: exporting ? "rgba(255,255,255,0.08)" : "rgba(160,90,255,0.18)",
            color: "white",
            fontWeight: 900,
            letterSpacing: 0.6,
            cursor: exporting ? "not-allowed" : "pointer",
            boxShadow: exporting ? "none" : "0 0 22px rgba(160,90,255,0.12)",
            textTransform: "uppercase",
          }}
        >
          {exporting ? "Esportazione PNG..." : "Esporta PNG tabella"}
                </button>

        <button
          type="button"
          onClick={() => setShowProvisionalExportModal(true)}
          disabled={exporting}
          style={{
            padding: "12px 16px",
            borderRadius: 14,
            border: "1px solid rgba(255,215,0,0.35)",
            background: "rgba(255,215,0,0.12)",
            color: "#ffdf80",
            fontWeight: 900,
            letterSpacing: 0.6,
            cursor: exporting ? "not-allowed" : "pointer",
            textTransform: "uppercase",
            boxShadow: "0 0 18px rgba(255,215,0,0.08)",
          }}
        >
          Esporta PNG provvisori
        </button>

                <button
          type="button"
          onClick={() => setShowDefinitiveExportModal(true)}
          disabled={exporting}
          style={{
            padding: "12px 16px",
            borderRadius: 14,
            border: "1px solid rgba(255,215,0,0.55)",
            background: "rgba(255,215,0,0.18)",
            color: "#ffe58a",
            fontWeight: 900,
            letterSpacing: 0.6,
            cursor: exporting ? "not-allowed" : "pointer",
            textTransform: "uppercase",
            boxShadow: "0 0 18px rgba(255,215,0,0.12)",
          }}
        >
          Esporta PNG definitivi
        </button>
        
        <label
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            padding: "10px 12px",
            borderRadius: 14,
            border: "1px solid rgba(255,215,0,0.22)",
            background: exportMetaInPng ? "rgba(255,215,0,0.14)" : "rgba(255,255,255,0.06)",
            color: "white",
            cursor: "pointer",
            fontWeight: 900,
            letterSpacing: 0.4,
            textTransform: "uppercase",
            fontSize: 12,
            boxShadow: exportMetaInPng ? "0 0 18px rgba(255,215,0,0.10)" : "none",
            userSelect: "none",
          }}
        >
          <input
            type="checkbox"
            checked={exportMetaInPng}
            onChange={(e) => setExportMetaInPng(e.target.checked)}
            style={{ transform: "scale(1.1)" }}
          />
          Includi Lobby, Gara, Lega
        </label>

        {hasAnyPenalty && (
          <div style={{ fontSize: 12, opacity: 0.82 }}>
            PNG e CSV stanno usando la <b>classifica post-penalità</b>.
          </div>
        )}
      </div>
    </div>
  )}
</div>

{loading && (
  <div
    style={{
      width: "100%",
      marginTop: -6,
      paddingLeft: 6,
      display: "grid",
      gap: 10,
    }}
  >
    <div
      style={{
        position: "relative",
        height: 12,
        maxWidth: 420,
        borderRadius: 999,
        background: "rgba(255,255,255,0.06)",
        overflow: "hidden",
        border: "1px solid rgba(255,255,255,0.10)",
        boxShadow: "inset 0 0 14px rgba(0,0,0,0.25)",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 999,
          background:
            "linear-gradient(90deg, rgba(255,215,0,0.08), rgba(220,220,220,0.06), rgba(160,90,255,0.08))",
        }}
      />

      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: "-35%",
          width: "35%",
          borderRadius: 999,
          background:
            "linear-gradient(90deg, rgba(255,215,0,0.95), rgba(220,220,220,0.95), rgba(160,90,255,0.95))",
          boxShadow:
            "0 0 18px rgba(255,215,0,0.25), 0 0 22px rgba(160,90,255,0.18)",
          animation: "unionLoadSlide 2.8s ease-in-out infinite",
        }}
      />

      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: "-20%",
          width: "20%",
          borderRadius: 999,
          background:
            "linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.42), rgba(255,255,255,0))",
          filter: "blur(2px)",
          animation: "unionLoadShine 2.8s ease-in-out infinite",
        }}
      />
    </div>

    <div style={{ fontSize: 12, opacity: 0.75 }}>
      Elaborazione immagini e generazione CSV...
    </div>
  </div>
)}

{error && (
  <pre
    style={{
      whiteSpace: "pre-wrap",
      color: "#ff6b6b",
      background: "rgba(0,0,0,0.35)",
      border: "1px solid rgba(255,255,255,0.10)",
      padding: 12,
      borderRadius: 14,
      overflowX: "auto",
    }}
  >
    {error}
  </pre>
)}

{displayRows.length > 0 && (matchSummary.fields.gara === "warn" || matchSummary.fields.lega === "warn") && (
  <div
    style={{
      borderRadius: 14,
      border: "1px solid rgba(255,215,0,0.28)",
      background: "rgba(255,215,0,0.08)",
      padding: 12,
      display: "flex",
      gap: 12,
      flexWrap: "wrap",
      alignItems: "center",
    }}
  >
    {matchSummary.fields.gara === "warn" && (
      <>
        <div style={{ fontSize: 13, fontWeight: 800 }}>
          Numero gara mancante:
        </div>
        <input
          type="text"
          inputMode="numeric"
          value={manualGaraOverride}
          onChange={(e) => setManualGaraOverride(e.target.value.replace(/[^\d]/g, ""))}
          placeholder="Es. 5"
          style={{
            width: 90,
            padding: "10px 12px",
            borderRadius: 10,
            border: "1px solid rgba(255,255,255,0.16)",
            background: "rgba(0,0,0,0.22)",
            color: "white",
            fontWeight: 800,
          }}
        />
      </>
    )}

    {matchSummary.fields.lega === "warn" && (
      <>
        <div style={{ fontSize: 13, fontWeight: 800 }}>
          Lega mancante:
        </div>
        <input
          type="text"
          value={manualLegaOverride}
          onChange={(e) => setManualLegaOverride(e.target.value.toUpperCase())}
          placeholder="Es. PRO"
          style={{
            width: 140,
            padding: "10px 12px",
            borderRadius: 10,
            border: "1px solid rgba(255,255,255,0.16)",
            background: "rgba(0,0,0,0.22)",
            color: "white",
            fontWeight: 800,
          }}
        />
      </>
    )}
  </div>
)}

{showTable && finalRows.length > 0 && (
  <ResultsTable
    previewRows={finalRowsWithDnp}
    bestRaceLap={bestRaceLap}
    unionMeta={{ ...unionMeta, gara: normalizedGaraForOutput, lega: effectiveLega }}
    prtMode={prtMode}
    unionMode={unionMode}
    penalties={penalties}
    dgMeasureTypes={dgMeasureTypes}
    dgSpecialMeasures={dgSpecialMeasures}
    onAbsenceClick={(row) => {
  const key = getPrtRowStableKey(row.sourcePosGara)
  const currentValue = tempoLikeGt7(row).trim().toUpperCase()

  setVerifiedAbsences((prev) => ({
    ...prev,
    [key]: true,
  }))

  setAbsenceOverrides((prev) => ({
    ...prev,
    [key]: currentValue === "ASS-G" ? "ASS-I" : "ASS-G",
  }))
}}
    tableTitle="Classifica (output)"
    verifiedAbsences={verifiedAbsences}
    unjustifiedAbsenceCounts={unjustifiedAbsenceCounts}
  />
)}

{displayRows.length > 0 && (
  <div
    style={{
      borderRadius: 14,
      border: "1px solid rgba(255,255,255,0.10)",
      background: "rgba(255,255,255,0.05)",
      padding: 12,
      display: "flex",
      gap: 12,
      flexWrap: "wrap",
      alignItems: "center",
    }}
  >
    <div style={{ fontSize: 13, fontWeight: 800 }}>
      Correzioni Manuali
    </div>

    <button
      onClick={openPilotCorrectionModal}
      style={{
        padding: "10px 12px",
        borderRadius: 10,
        border: "1px solid rgba(255,255,255,0.16)",
        background: "rgba(255,255,255,0.08)",
        color: "white",
        cursor: "pointer",
        fontWeight: 800,
        textTransform: "uppercase",
        fontSize: 12,
      }}
    >
      Modifica Pilota
    </button>

    <button
      onClick={openAutoCorrectionModal}
      style={{
        padding: "10px 12px",
        borderRadius: 10,
        border: "1px solid rgba(255,255,255,0.16)",
        background: "rgba(255,255,255,0.08)",
        color: "white",
        cursor: "pointer",
        fontWeight: 800,
        textTransform: "uppercase",
        fontSize: 12,
      }}
    >
      Modifica Auto
    </button>

    <button
  onClick={openQualiCorrectionModal}
  style={{
    padding: "10px 12px",
    borderRadius: 10,
    border: "1px solid rgba(255,255,255,0.16)",
    background: "rgba(255,255,255,0.08)",
    color: "white",
    cursor: "pointer",
    fontWeight: 800,
    textTransform: "uppercase",
    fontSize: 12,
  }}
>
  Modifica Qualifiche
</button>

    <button
      onClick={openDistaccoCorrectionModal}
      style={{
        padding: "10px 12px",
        borderRadius: 10,
        border: "1px solid rgba(255,255,255,0.16)",
        background: "rgba(255,255,255,0.08)",
        color: "white",
        cursor: "pointer",
        fontWeight: 800,
        textTransform: "uppercase",
        fontSize: 12,
      }}
    >
      Modifica Distacco
    </button>

    <button
      onClick={resetAllManualCorrections}
      style={{
        padding: "10px 12px",
        borderRadius: 10,
        border: "1px solid rgba(239,68,68,0.35)",
        background: "rgba(239,68,68,0.14)",
        color: "white",
        cursor: "pointer",
        fontWeight: 800,
        textTransform: "uppercase",
        fontSize: 12,
      }}
    >
      Rimuovi modifiche
    </button>
  </div>
)}

{displayRows.length > 0 && (
  <div
    style={{
      borderRadius: 16,
      border: "1px solid rgba(255,255,255,0.10)",
      background: "rgba(0,0,0,0.18)",
      padding: 14,
      display: "grid",
      gap: 12,
      boxShadow: "0 10px 30px rgba(0,0,0,0.20)",
    }}
  >
    <div
  onClick={() => setDgOpen((prev) => !prev)}
  style={{
    display: "flex",
    justifyContent: "space-between",
    gap: 12,
    flexWrap: "wrap",
    alignItems: "center",
    cursor: "pointer",
  }}
>
      <div style={{ display: "grid", gap: 4 }}>
        <div style={{ fontWeight: 900, opacity: 0.96 }}>Direzione Gara</div>
        <div style={{ fontSize: 12, opacity: 0.72 }}>
          Gestione penalità, doppiati e stati finali senza modificare il motore OCR.
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
  <div
    style={{
      padding: "8px 12px",
      borderRadius: 12,
      border: "1px solid rgba(255,255,255,0.10)",
      background: "rgba(255,255,255,0.05)",
      fontSize: 12,
      opacity: 0.82,
      fontWeight: 800,
      letterSpacing: 0.3,
      textTransform: "uppercase",
    }}
  >
    Ordine DG: Pilota • Penalità • Gap doppiato • DNF/DNFV
  </div>

  <div
    style={{
      width: 36,
      height: 36,
      borderRadius: 10,
      border: "1px solid rgba(255,255,255,0.12)",
      background: "rgba(255,255,255,0.06)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: 14,
      fontWeight: 900,
      opacity: 0.9,
      flexShrink: 0,
    }}
  >
    {dgOpen ? "▲" : "▼"}
  </div>
</div>
    </div>

    <div
  style={{
    display: dgOpen ? "block" : "none",
    fontSize: 12,
    opacity: 0.82,
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(255,255,255,0.03)",
    lineHeight: 1.45,
  }}
>
  In esportazione PNG viene mostrato solo il totale delle penalità applicate dalla Direzione Gara.
  <br />
  Le penalità possono essere inserite anche per i piloti <b>doppiati</b> senza gap finale manuale, ma <b>non influenzano la classifica</b> finché il gap non viene compilato.
</div>

<div
  style={{
    display: dgOpen ? "block" : "none",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.08)",
    overflow: "hidden",
  }}
>
  <table
    style={{
      width: "100%",
      borderCollapse: "collapse",
      tableLayout: "fixed",
    }}
  >
        <thead
          style={{
            position: "sticky",
            top: 0,
            zIndex: 2,
            background: "rgba(10,12,18,0.95)",
            backdropFilter: "blur(10px)",
          }}
        >
          <tr>
            <th
              style={{
                padding: "10px 10px",
                textAlign: "left",
                fontSize: 11,
                opacity: 0.82,
                width: "18%",
              }}
            >
              Pilota
            </th>

            <th
              style={{
                padding: "10px 10px",
                textAlign: "center",
                fontSize: 11,
                opacity: 0.82,
                width: "50%",
              }}
            >
              Penalità
            </th>

            <th
              style={{
                padding: "10px 10px",
                textAlign: "center",
                fontSize: 11,
                opacity: 0.82,
                width: "17%",
              }}
            >
              Gap finale doppiato
            </th>

            <th
              style={{
                padding: "10px 10px",
                textAlign: "center",
                fontSize: 11,
                opacity: 0.82,
                width: "15%",
              }}
            >
              STATO DG
            </th>
          </tr>
        </thead>

        <tbody>
          {dgInfo.map(
  ({ row, isDoppiato, doppiaggioLabel, isDnf, isAbsence, absenceValue, key, manualGap, manualGapValid }, idx) => {
            const dnfValue = dnfOverrides[key] || "NC"
            const penaltySeconds = penalties[key] || 0
            const dgMeasureType = dgMeasureTypes[key] || "NONE"
            const unjustifiedAbsenceCount =
  unjustifiedAbsenceCounts[normalizeDriverNameForChampionship(row.pilota)] || 0

            return (
              <tr
                key={`dg-${row.sourcePosGara}-${row.pilota}-${idx}`}
                style={{
                  background: idx % 2 === 0 ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.10)",
                }}
              >
                <TableCell>
  <div style={{ display: "grid", gap: 4 }}>
    <span>{row.pilota}</span>

    {unjustifiedAbsenceCount >= 2 ? (
      <span
        style={{
          fontSize: 11,
          fontWeight: 900,
          color: "#ff6b6b",
          letterSpacing: 0.2,
        }}
      >
        ⚠ 2 ASSENZE INGIUSTIFICATE — VALUTARE DSQ
      </span>
    ) : null}
  </div>
</TableCell>

                <TableCell align="center">
  <div
    style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
    }}
  >
    <select
      value={dgMeasureType === "P_S" ? "P_S" : dgMeasureType}
      onChange={(e) =>
        setDgMeasureType(
          row.sourcePosGara,
          e.target.value as DgMeasureType
        )
      }
      style={{
        width: 110,
        padding: "8px 6px",
        borderRadius: 10,
        border: "1px solid rgba(255,255,255,0.14)",
        background: "rgba(0,0,0,0.26)",
        color: "white",
        fontWeight: 900,
        textAlign: "center",
      }}
    >
      <option value="NONE">—</option>
      <option value="P">PENALITÀ</option>
      <option value="S">SEGNALAZIONE</option>
      <option value="P_S">PENALITÀ + SEGNALAZIONE</option>
      <option value="INFONDATO">INFONDATO</option>
    </select>

    {(dgMeasureType === "P" || dgMeasureType === "S" || dgMeasureType === "P_S") && (
  <>
  {/* PENALITÀ IN SECONDI */}
  {(dgMeasureType === "P" || dgMeasureType === "P_S") && (
    <>
      <select
        value={penaltySeconds || ""}
        onChange={(e) =>
          setUnionPenaltySeconds(row.sourcePosGara, e.target.value)
        }
        style={{
          width: 92,
          maxWidth: "100%",
          padding: "8px 8px",
          borderRadius: 10,
          border: "1px solid rgba(255,255,255,0.14)",
          background: "rgba(0,0,0,0.26)",
          color: "white",
          textAlign: "center",
          fontWeight: 900,
          fontFamily:
            "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
        }}
      >
        <option value="">—</option>
        {Array.from({ length: 16 }, (_, i) => (i + 1) * 5).map(
          (seconds) => (
            <option key={seconds} value={seconds}>
              {seconds}
            </option>
          )
        )}
      </select>

      <span
        style={{
          fontSize: 12,
          opacity: 0.72,
          fontWeight: 800,
        }}
      >
        sec
      </span>
    </>
  )}

  {/* SEGNALAZIONE */}
  {(dgMeasureType === "S" || dgMeasureType === "P_S") && (
    <select
      value={dgSpecialMeasures[key] || ""}
      onChange={(e) => {
        const value = e.target.value

        setDgSpecialMeasures((prev) => {
          const next = { ...prev }

         if (
  value === "NEXT_RACE_DSQ" ||
  value === "NEXT_RACE_GRID_MINUS_5" ||
    value === "NEXT_QUALIFYING_DSQ" ||
  value === "CURRENT_RACE_DSQ" ||
  value === "UNAUTHORIZED_STICKERS"
) {
  next[key] = value
} else {
            delete next[key]
          }

          return next
        })
      }}
      style={{
        width: 320,
        maxWidth: "100%",
        padding: "8px 8px",
        borderRadius: 10,
        border: "1px solid rgba(255,255,255,0.14)",
        background: "rgba(0,0,0,0.26)",
        color: "white",
        textAlign: "center",
        fontWeight: 900,
        fontFamily:
          "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
      }}
    >
      <option value="">—</option>

      <option value="NEXT_RACE_DSQ">
        SQUALIFICA DALLA PROSSIMA GARA
      </option>

      <option value="NEXT_RACE_GRID_MINUS_5">
        -5 POSIZIONI IN GRIGLIA PROSSIMA GARA
      </option>
      <option value="NEXT_QUALIFYING_DSQ">
  SQUALIFICA DALLA PROSSIMA QUALIFICA
</option>
<option value="CURRENT_RACE_DSQ">
  SQUALIFICA DALLA GARA
</option>
<option value="UNAUTHORIZED_STICKERS">
  UTILIZZO ADESIVI NON AUTORIZZATI
</option>
    </select>
  )}

  {/* RIEPILOGO PENALITÀ */}
  <div
    style={{
      minWidth: 88,
      fontSize: 12,
      fontWeight: 900,
      color:
        penaltySeconds > 0
          ? "#ffb3b3"
          : "rgba(255,255,255,0.55)",
    }}
  >
    {penaltySeconds > 0
      ? formatPenaltyDisplay(penaltySeconds)
      : "-"}
  </div>
</>
)}
  </div>
</TableCell>

                  <TableCell align="center">
                    {isDoppiato ? (
                      <div style={{ display: "grid", gap: 6, justifyItems: "center" }}>
                        <input
                          value={manualGap}
                          onChange={(e) => setLapOverrideValue(row.sourcePosGara, e.target.value)}
                          placeholder="1:14.960"
                          style={{
                            width: 130,
                            padding: "8px 10px",
                            borderRadius: 10,
                            border: "1px solid rgba(255,255,255,0.14)",
                            background: "rgba(0,0,0,0.26)",
                            color: "white",
                            textAlign: "center",
                            fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                          }}
                        />
                        {doppiaggioLabel && (
  <div
    style={{
      fontSize: 12,
      fontWeight: 950,
      letterSpacing: 0.5,
      color: "#ffb347",
    }}
  >
    DOPPIATO •{" "}
    {doppiaggioLabel.replace(
      /^(\d+)GIRO$/i,
      (_match: string, n: string) =>
        `${n} ${n === "1" ? "GIRO" : "GIRI"}`
    )}
  </div>
)}
                        <div
                          style={{
                            fontSize: 11,
                            opacity: manualGapValid ? 0.65 : 1,
                            color: manualGapValid ? "rgba(255,255,255,0.65)" : "#ff8a8a",
                          }}
                        >
                          {manualGap.trim()
                            ? manualGapValid
                              ? "Gap finale valido"
                              : "Usa m:ss.mmm"
                            : "Inserisci il gap dal pilota che precede"}
                        </div>
                      </div>
                    ) : (
                      "-"
                    )}
                  </TableCell>

                  <TableCell align="center">
  <div style={{ display: "grid", gap: 8, justifyItems: "center" }}>
    {isDnf ? (
      <select
        value={dnfValue}
        onChange={(e) => setDnfOverrideValue(row.sourcePosGara, e.target.value)}
        style={{
          minWidth: 120,
          padding: "8px 10px",
          borderRadius: 10,
          border: "1px solid rgba(255,255,255,0.14)",
          background: "rgba(0,0,0,0.26)",
          color: "white",
        }}
      >
        <option value="NC" style={{ background: "#11151d", color: "white" }}>
          NC
        </option>
        <option value="BOX" style={{ background: "#11151d", color: "white" }}>
          BOX
        </option>
      </select>
    ) : isAbsence ? (
      <select
        value={absenceValue}
        onChange={(e) => setAbsenceOverrideValue(row.sourcePosGara, e.target.value)}
        style={{
          minWidth: 120,
          padding: "8px 10px",
          borderRadius: 10,
          border: "1px solid rgba(255,255,255,0.14)",
          background: "rgba(0,0,0,0.26)",
          color: "white",
        }}
      >
        <option value="ASS-I" style={{ background: "#11151d", color: "white" }}>
          ASS-I
        </option>
        <option value="ASS-G" style={{ background: "#11151d", color: "white" }}>
          ASS-G
        </option>
      </select>
    ) : (
      <span>-</span>
    )}

    <label
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        fontSize: 11,
        fontWeight: 900,
        cursor: "pointer",
      }}
    >
      <input
        type="checkbox"
        checked={!!manualDsqOverrides[key]}
        onChange={(e) =>
          setManualDsqOverrideValue(row.sourcePosGara, e.target.checked)
        }
      />
      DSQ
    </label>
  </div>
</TableCell>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )}

<div
  style={{
    borderRadius: 16,
    border: "1px solid rgba(255,255,255,0.10)",
    background: "rgba(0,0,0,0.18)",
    padding: 14,
    display: "grid",
    gap: 12,
    boxShadow: "0 10px 30px rgba(0,0,0,0.20)",
  }}
>
  <div
    onClick={() => setDrawerOpen((prev) => !prev)}
    style={{
      display: "flex",
      justifyContent: "space-between",
      gap: 12,
      flexWrap: "wrap",
      alignItems: "center",
      cursor: "pointer",
    }}
  >
    <div style={{ display: "grid", gap: 4 }}>
      <div style={{ fontWeight: 900, opacity: 0.96 }}>
        Cassetto piloti per lega
      </div>

      <div style={{ fontSize: 12, opacity: 0.72, lineHeight: 1.45 }}>
  Fonte ufficiale dei piloti per ogni Rank. Le assenze vengono rilevate confrontando i piloti attesi con quelli effettivamente presenti in gara.
</div>
    </div>

    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
      <div
        style={{
          padding: "8px 12px",
          borderRadius: 12,
          border: "1px solid rgba(255,255,255,0.10)",
          background: "rgba(255,255,255,0.05)",
          fontSize: 12,
          opacity: 0.82,
          fontWeight: 800,
          letterSpacing: 0.3,
          textTransform: "uppercase",
        }}
      >
        {CHAMPIONSHIP_LEAGUES.reduce(
  (total, league) => total + (workbenchDriverLeagueMap[league]?.length || 0),
  0
)} piloti totali
      </div>

      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: 10,
          border: "1px solid rgba(255,255,255,0.12)",
          background: "rgba(255,255,255,0.06)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 14,
          fontWeight: 900,
          opacity: 0.9,
          flexShrink: 0,
        }}
      >
        {drawerOpen ? "▲" : "▼"}
      </div>
    </div>
  </div>

  <div
    style={{
      display: drawerOpen ? "grid" : "none",
      gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
      gap: 10,
    }}
  >
    {CHAMPIONSHIP_LEAGUES.map((league) => (
      <div
        key={league}
        style={{
          borderRadius: 12,
          border: "1px solid rgba(255,255,255,0.10)",
          background:
            selectedLeague === league
              ? "linear-gradient(180deg, rgba(255,215,0,0.10), rgba(255,255,255,0.03))"
              : "rgba(255,255,255,0.04)",
          padding: 10,
          display: "grid",
          gap: 8,
          minHeight: 140,
        }}
      >
        <div
          style={{
            fontWeight: 900,
            fontSize: 12,
            letterSpacing: 0.35,
            textTransform: "uppercase",
            display: "flex",
            justifyContent: "space-between",
            gap: 8,
            alignItems: "center",
          }}
        >
          <span>{league}</span>
          <span style={{ opacity: 0.72 }}>
            {workbenchDriverLeagueMap[league]?.length || 0}
          </span>
        </div>

        <div style={{ display: "flex", gap: 6 }}>
  <input
    value={drawerDrafts[league] || ""}
    onChange={(e) =>
      setDrawerDrafts((prev) => ({
        ...prev,
        [league]: e.target.value,
      }))
    }
    onKeyDown={(e) => {
      if (e.key === "Enter") {
        addPilotToLeagueDrawer(league)
      }
    }}
    placeholder="Aggiungi pilota"
    style={{
      flex: 1,
      minWidth: 0,
      padding: "8px 10px",
      borderRadius: 10,
      border: "1px solid rgba(255,255,255,0.14)",
      background: "rgba(0,0,0,0.24)",
      color: "white",
      fontSize: 12,
      boxSizing: "border-box",
    }}
  />

  <button
    onClick={() => addPilotToLeagueDrawer(league)}
    style={{
      padding: "8px 10px",
      borderRadius: 10,
      border: "1px solid rgba(34,197,94,0.30)",
      background: "rgba(34,197,94,0.16)",
      color: "white",
      cursor: "pointer",
      fontWeight: 900,
      fontSize: 12,
      flexShrink: 0,
    }}
  >
    +
  </button>
</div>

{/* 🔥 BULK LIST QUI */}
<div style={{ display: "grid", gap: 6 }}>
  <textarea
    value={drawerBulkDrafts[league] || ""}
    onChange={(e) =>
      setDrawerBulkDrafts((prev) => ({
        ...prev,
        [league]: e.target.value,
      }))
    }
    placeholder="Incolla elenco piloti, uno per riga"
    rows={5}
    style={{
      width: "100%",
      padding: "10px 12px",
      borderRadius: 10,
      border: "1px solid rgba(255,255,255,0.14)",
      background: "rgba(0,0,0,0.24)",
      color: "white",
      fontSize: 12,
      lineHeight: 1.4,
      resize: "vertical",
      boxSizing: "border-box",
      fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial",
    }}
  />

  <button
    onClick={() => applyBulkPilotsToLeagueDrawer(league)}
    style={{
      padding: "8px 10px",
      borderRadius: 10,
      border: "1px solid rgba(96,165,250,0.30)",
      background: "rgba(96,165,250,0.16)",
      color: "white",
      cursor: "pointer",
      fontWeight: 900,
      fontSize: 12,
      textTransform: "uppercase",
      letterSpacing: 0.3,
    }}
  >
    Carica lista
  </button>
</div>

<div style={{ display: "grid", gap: 4 }}>
  {(workbenchDriverLeagueMap[league] || []).length === 0 ? (
    <div style={{ fontSize: 12, opacity: 0.45 }}>Nessun pilota</div>
  ) : (
    workbenchDriverLeagueMap[league].map((pilot) => (
      <div
        key={`${league}-${pilot}`}
        id={`drawer-pilot-${league}-${normalizeDriverNameForChampionship(pilot)}`}
        style={{
          display: "grid",
          gap: 4,
          padding: "6px 0",
          borderBottom: "1px solid rgba(255,255,255,0.06)",
          outline:
            highlightDrawerPilot === pilot
              ? "2px solid rgba(255,215,0,0.95)"
              : undefined,
          boxShadow:
            highlightDrawerPilot === pilot
              ? "0 0 18px rgba(255,215,0,0.35)"
              : undefined,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              minWidth: 0,
            }}
          >
            {editingDriverTeam === pilot ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  flexShrink: 0,
                }}
              >
    <input
      autoFocus
      value={editingDriverTeamDraft}
      onChange={(e) => setEditingDriverTeamDraft(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          saveDriverTeamOverride(pilot)
        }

        if (e.key === "Escape") {
          setEditingDriverTeam(null)
          setEditingDriverTeamDraft("")
        }
      }}
      maxLength={8}
      style={{
        width: 54,
        padding: "3px 5px",
        borderRadius: 6,
        border: "1px solid rgba(255,215,0,0.45)",
        background: "rgba(0,0,0,0.35)",
        color: "white",
        fontSize: 10,
        fontWeight: 900,
        textAlign: "center",
        outline: "none",
      }}
    />

    <button
      onClick={() => saveDriverTeamOverride(pilot)}
      style={{
        width: 24,
        height: 24,
        borderRadius: 6,
        border: "1px solid rgba(34,197,94,0.45)",
        background: "rgba(34,197,94,0.16)",
        color: "white",
        cursor: "pointer",
        fontWeight: 900,
      }}
      title="Salva Team"
    >
      ✓
    </button>
  </div>
) : (
  <button
    onClick={() => {
      setEditingDriverTeam(pilot)
      setEditingDriverTeamDraft(
        driverTeamOverrides[pilot] ||
          getUnionDriverTeamCode(pilot) ||
          ""
      )
    }}
    style={{
      minWidth: 42,
      padding: "2px 6px",
      borderRadius: 6,
      border: "1px solid rgba(255,215,0,0.22)",
      background: "rgba(255,215,0,0.08)",
      color: "white",
      fontSize: 10,
      fontWeight: 900,
      textAlign: "center",
      flexShrink: 0,
      cursor: "pointer",
    }}
    title={`Modifica Team di ${pilot}`}
  >
    {driverTeamOverrides[pilot] || getUnionDriverTeamCode(pilot) || "—"}
  </button>
)}

  <div
    style={{
      fontSize: 12,
      opacity: 0.88,
      whiteSpace: "nowrap",
      overflow: "hidden",
      textOverflow: "ellipsis",
    }}
    title={pilot}
  >
    {pilot}
  </div>
</div>

      <div
  style={{
    display: "flex",
    alignItems: "center",
    gap: 4,
    flexShrink: 0,
  }}
>
  <button
    type="button"
    onClick={() => editPilotIdFromLeagueDrawer(league, pilot)}
    style={{
      width: 24,
      height: 24,
      borderRadius: 8,
      border: "1px solid rgba(96,165,250,0.28)",
      background: "rgba(96,165,250,0.14)",
      color: "white",
      cursor: "pointer",
      fontWeight: 900,
      flexShrink: 0,
      lineHeight: 1,
    }}
    title={`Modifica ID GT7 di ${pilot}`}
  >
    ✎
  </button>

  <button
    type="button"
    onClick={() => removePilotFromLeagueDrawer(league, pilot)}
    style={{
      width: 24,
      height: 24,
      borderRadius: 8,
      border: "1px solid rgba(239,68,68,0.28)",
      background: "rgba(239,68,68,0.14)",
      color: "white",
      cursor: "pointer",
      fontWeight: 900,
      flexShrink: 0,
      lineHeight: 1,
    }}
    title={`Rimuovi ${pilot}`}
  >
    ×
  </button>
</div>
    </div>
  </div>
))
          )}
        </div>
      </div>
    ))}
  </div>
</div>

{isMovementRound(currentRace) && (
  <div
    style={{
      borderRadius: 16,
      border: "1px solid rgba(255,255,255,0.10)",
      background: "rgba(0,0,0,0.18)",
      padding: 14,
      display: "grid",
      gap: 12,
      boxShadow: "0 10px 30px rgba(0,0,0,0.20)",
    }}
  >
    <div
      onClick={() => setMovementPanelOpen((prev) => !prev)}
      style={{
        display: "flex",
        justifyContent: "space-between",
        gap: 12,
        flexWrap: "wrap",
        alignItems: "center",
        cursor: "pointer",
      }}
    >
      <div style={{ display: "grid", gap: 4 }}>
        <div style={{ fontWeight: 900, opacity: 0.96 }}>
          Promozioni / Retrocessioni Rank
        </div>

        <div style={{ fontSize: 12, opacity: 0.72, lineHeight: 1.45 }}>
  Gestione manuale dei cambi Rank. Promozioni e retrocessioni vengono
  applicate solo quando stabilite dalla Direzione Gara.
</div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <div
          style={{
            padding: "8px 12px",
            borderRadius: 12,
            border: "1px solid rgba(255,255,255,0.10)",
            background: hasCurrentRoundMovements
              ? "rgba(34,197,94,0.14)"
              : "rgba(255,255,255,0.05)",
            fontSize: 12,
            opacity: 0.82,
            fontWeight: 800,
            letterSpacing: 0.3,
            textTransform: "uppercase",
          }}
        >
          {hasCurrentRoundMovements ? "Movimenti presenti" : "Nessun movimento"}
        </div>

        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            border: "1px solid rgba(255,255,255,0.12)",
            background: "rgba(255,255,255,0.06)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 14,
            fontWeight: 900,
            opacity: 0.9,
            flexShrink: 0,
          }}
        >
          {movementPanelOpen ? "▲" : "▼"}
        </div>
      </div>
    </div>

    <div
      style={{
        display: movementPanelOpen ? "grid" : "none",
        gap: 12,
      }}
    >
      <div
  style={{
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(255,255,255,0.03)",
    padding: 12,
    display: "grid",
    gridTemplateColumns:
      movementDrawerAction !== "move"
        ? "repeat(6, minmax(0, 1fr))"
        : "repeat(5, minmax(0, 1fr))",
    gap: 10,
    alignItems: "start",
  }}
>
        <div style={{ display: "grid", gap: 6 }}>
          <label style={{ fontSize: 11, opacity: 0.8, fontWeight: 900, textTransform: "uppercase" }}>
            Lega origine
          </label>
          <select
            value={movementDraftLeague}
            onChange={(e) => setMovementDraftLeague(e.target.value as ChampionshipLeagueKey)}
            style={{
              width: "100%",
              padding: "10px 12px",
              borderRadius: 10,
              border: "1px solid rgba(255,255,255,0.14)",
              background: "rgba(0,0,0,0.24)",
              color: "white",
            }}
          >
            {CHAMPIONSHIP_LEAGUES.map((league) => (
              <option key={league} value={league} style={{ background: "#11151d", color: "white" }}>
                {league}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: "grid", gap: 6 }}>
  <label style={{ fontSize: 11, opacity: 0.8, fontWeight: 900, textTransform: "uppercase" }}>
    Pilota
  </label>
  <select
    value={movementDraftDriverName}
    onChange={(e) => setMovementDraftDriverName(e.target.value)}
    style={{
      width: "100%",
      padding: "10px 12px",
      borderRadius: 10,
      border: "1px solid rgba(255,255,255,0.14)",
      background: "rgba(0,0,0,0.24)",
      color: "white",
    }}
  >
    <option value="" style={{ background: "#11151d", color: "white" }}>
      Seleziona pilota...
    </option>

    {(workbenchDriverLeagueMap[movementDraftLeague] || []).map((pilot) => (
  <option
    key={`${movementDraftLeague}-${pilot}`}
    value={pilot}
    style={{ background: "#11151d", color: "white" }}
  >
    {pilot}
  </option>
))}
</select>
</div>

        <div style={{ display: "grid", gap: 6 }}>
          <label style={{ fontSize: 11, opacity: 0.8, fontWeight: 900, textTransform: "uppercase" }}>
            Tipo movimento
          </label>
          <select
  value={movementDraftType}
  onChange={(e) => setMovementDraftType(e.target.value as MovementType)}
  style={{
    width: "100%",
    padding: "10px 12px",
    borderRadius: 10,
    border: "1px solid rgba(255,255,255,0.14)",
    background: "rgba(0,0,0,0.24)",
    color: "white",
  }}
>
  <option value="promote" style={{ color: "#22c55e" }}>
    Promozione
  </option>
  <option value="relegate" style={{ color: "#ef4444" }}>
    Retrocessione
  </option>
</select>
        </div>

        <div style={{ display: "grid", gap: 6 }}>
  <label
    style={{
      fontSize: 11,
      opacity: 0.8,
      fontWeight: 900,
      textTransform: "uppercase",
    }}
  >
    Azione cassetto
  </label>

  <select
    value={movementDrawerAction}
    onChange={(e) =>
      setMovementDrawerAction(e.target.value as MovementDrawerAction)
    }
    style={{
      width: "100%",
      padding: "10px 12px",
      borderRadius: 10,
      border: "1px solid rgba(255,255,255,0.14)",
      background: "rgba(0,0,0,0.24)",
      color: "white",
    }}
  >
    <option value="move">Move Pilota</option>
    <option value="swap">Swap Pilota</option>
    <option value="replace_remove">Replace Pilota</option>
  </select>
</div>

{movementDrawerAction !== "move" && (
  <div style={{ display: "grid", gap: 6 }}>
    <label
      style={{
        fontSize: 11,
        opacity: 0.8,
        fontWeight: 900,
        textTransform: "uppercase",
      }}
    >
      Pilota target
    </label>

    <select
      value={movementDraftTargetDriver || ""}
      onChange={(e) =>
        setMovementDraftTargetDriver(e.target.value)
      }
      style={{
        width: "100%",
        padding: "10px 12px",
        borderRadius: 10,
        border: "1px solid rgba(255,255,255,0.14)",
        background: "rgba(0,0,0,0.24)",
        color: "white",
      }}
    >
      <option value="">Seleziona pilota...</option>

      {(workbenchDriverLeagueMap[movementDraftTargetLeague] || []).map((pilot) => (
        <option key={pilot} value={pilot}>
          {pilot}
        </option>
      ))}
    </select>
  </div>
)}

        <div style={{ display: "grid", gap: 6 }}>
  <label
    style={{
      fontSize: 11,
      opacity: 0.8,
      fontWeight: 900,
      textTransform: "uppercase",
    }}
  >
    Lega destinazione
  </label>

  <select
    value={movementDraftTargetLeague}
    onChange={(e) => {
      setMovementDraftTargetLeague(
        e.target.value as ChampionshipLeagueKey
      )
      setMovementDraftTargetDriver("")
    }}
    style={{
      width: "100%",
      padding: "10px 12px",
      borderRadius: 10,
      border: "1px solid rgba(255,255,255,0.14)",
      background: "rgba(0,0,0,0.24)",
      color: "white",
      minHeight: 42,
      fontWeight: 800,
      boxSizing: "border-box",
      cursor: "pointer",
    }}
  >
    {CHAMPIONSHIP_LEAGUES
      .filter((league) => {
        const sourceIndex =
          CHAMPIONSHIP_LEAGUES.indexOf(movementDraftLeague)
        const targetIndex =
          CHAMPIONSHIP_LEAGUES.indexOf(league)

        return movementDraftType === "promote"
          ? targetIndex < sourceIndex
          : targetIndex > sourceIndex
      })
      .map((league) => (
        <option key={league} value={league}>
          {league}
        </option>
      ))}
  </select>
</div>
      </div>
<div style={{ display: "grid" }}>
  <button
    onClick={submitMovementDraft}
    style={{
      width: "100%",
      padding: "12px 16px",
      borderRadius: 12,
      border: "1px solid rgba(34,197,94,0.30)",
      background: "rgba(34,197,94,0.16)",
      color: "white",
      cursor: "pointer",
      fontWeight: 900,
      textTransform: "uppercase",
      letterSpacing: 0.35,
      fontSize: 12,
      boxSizing: "border-box",
    }}
  >
    Aggiungi movimento
  </button>
</div>
      <div
        style={{
          borderRadius: 12,
          border: "1px solid rgba(255,255,255,0.08)",
          background: "rgba(255,255,255,0.03)",
          overflow: "hidden",
        }}
      >
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            tableLayout: "fixed",
          }}
        >
          <thead
            style={{
              background: "rgba(10,12,18,0.96)",
            }}
          >
            <tr>
  <th style={{ padding: "10px", textAlign: "left", fontSize: 11, opacity: 0.82 }}>Lega origine</th>
  <th style={{ padding: "10px", textAlign: "left", fontSize: 11, opacity: 0.82 }}>Pilota</th>
  <th style={{ padding: "10px", textAlign: "center", fontSize: 11, opacity: 0.82 }}>Tipo</th>
  <th style={{ padding: "10px", textAlign: "center", fontSize: 11, opacity: 0.82 }}>Azione cassetto</th>
  <th style={{ padding: "10px", textAlign: "left", fontSize: 11, opacity: 0.82 }}>Pilota target</th>
  <th style={{ padding: "10px", textAlign: "center", fontSize: 11, opacity: 0.82 }}>Destinazione</th>
  <th style={{ padding: "10px", textAlign: "center", fontSize: 11, opacity: 0.82, width: 90 }}>Azione</th>
</tr>
          </thead>

          <tbody>
            {CHAMPIONSHIP_LEAGUES.flatMap((league) =>
              (getRoundMovementsForLeague(league) || []).map((entry, index) => (
                <tr
                  key={`${league}-${entry.driverName}-${entry.type}-${index}`}
                  style={{
                    background:
                      index % 2 === 0 ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.10)",
                  }}
                >
                  <td style={{ padding: "10px", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
  {entry.fromLeague}
</td>

<td style={{ padding: "10px", borderBottom: "1px solid rgba(255,255,255,0.08)", fontWeight: 700 }}>
  {entry.driverName}
</td>

<td
  style={{
    padding: "10px",
    borderBottom: "1px solid rgba(255,255,255,0.08)",
    textAlign: "center",
    textTransform: "uppercase",
    fontWeight: 900,
  }}
>
  {entry.type}
</td>

<td
  style={{
    padding: "10px",
    borderBottom: "1px solid rgba(255,255,255,0.08)",
    textAlign: "center",
    fontWeight: 800,
    textTransform: "uppercase",
  }}
>
  {entry.drawerAction === "move"
    ? "Move"
    : entry.drawerAction === "swap"
      ? "Swap"
      : "Replace"}
</td>

<td
  style={{
    padding: "10px",
    borderBottom: "1px solid rgba(255,255,255,0.08)",
    fontWeight: 700,
    opacity: entry.targetDriverName ? 0.92 : 0.45,
  }}
>
  {entry.targetDriverName || "-"}
</td>

<td
  style={{
    padding: "10px",
    borderBottom: "1px solid rgba(255,255,255,0.08)",
    textAlign: "center",
    fontWeight: 800,
  }}
>
  {entry.toLeague}
</td>

<td
  style={{
    padding: "10px",
    borderBottom: "1px solid rgba(255,255,255,0.08)",
    textAlign: "center",
  }}
>
  <button
                      onClick={() => removeRoundMovementEntry(league, index)}
                      style={{
                        padding: "6px 10px",
                        borderRadius: 8,
                        border: "1px solid rgba(239,68,68,0.28)",
                        background: "rgba(239,68,68,0.14)",
                        color: "white",
                        cursor: "pointer",
                        fontWeight: 900,
                        fontSize: 11,
                      }}
                    >
                      X
                    </button>
                  </td>
                </tr>
              ))
            )}

            {!hasCurrentRoundMovements && (
              <tr>
                <td
                  colSpan={7}
                  style={{
                    padding: "14px",
                    textAlign: "center",
                    opacity: 0.58,
                    fontSize: 12,
                  }}
                >
                  Storico promo/retro
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, flexWrap: "wrap" }}>
</div>
    </div>
  </div>
)}

<ChampionshipTableBlock
  selectedLeague={selectedLeague}
  currentRace={currentRace}
  championshipRacesIncludedLabel={championshipRacesIncludedLabel}
  driverChampionshipByLeague={driverChampionshipByLeague}
  exporting={false}
/>

{driverChampionshipByLeague[selectedLeague]?.length > 0 && (
  <div
    style={{
      borderRadius: 14,
      border: "1px solid rgba(255,255,255,0.10)",
      background: "rgba(255,255,255,0.05)",
      padding: 12,
      display: "flex",
      gap: 12,
      flexWrap: "wrap",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: 12,
    }}
  >
    <div style={{ display: "grid", gap: 4 }}>
      <div style={{ fontSize: 13, fontWeight: 800 }}>
        Export Classifica Generale Piloti
      </div>
      <div style={{ fontSize: 12, opacity: 0.72 }}>
  Esporta l'HTML della lega selezionata e lo memorizza anche tra gli HTML pronti per il portale generale.
</div>
    </div>

    <div
  style={{
    display: "grid",
    gap: 12,
    width: "100%",
  }}
>
  <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <select
      value={selectedLeague}
      onChange={(e) =>
        handleSelectLeague(e.target.value as ChampionshipLeagueKey)
      }
      style={{
        padding: "12px 16px",
        borderRadius: 14,
        border: "1px solid rgba(255,215,0,0.40)",
        background: "#252525",
        color: "#ffffff",
        cursor: "pointer",
        fontWeight: 900,
        fontSize: 13,
        minWidth: 160,
      }}
      title="Seleziona la lega da esportare"
    >
      {CHAMPIONSHIP_LEAGUES.map((league) => (
        <option key={league} value={league}>
          {league}
        </option>
      ))}
    </select>
    <button
      onClick={() => openExportModal("championship-html")}
      style={{
        padding: "12px 16px",
        borderRadius: 14,
        border: "1px solid rgba(96,165,250,0.30)",
        background: "rgba(96,165,250,0.16)",
        color: "white",
        cursor: "pointer",
        fontWeight: 900,
        letterSpacing: 0.5,
        textTransform: "uppercase",
        boxShadow: "0 0 18px rgba(96,165,250,0.10)",
      }}
    >
      Esporta HTML classifica
    </button>

    <button
  onClick={() => setUnionProvisionalExportDialog("preview")}
  style={{
    padding: "12px 16px",
    borderRadius: 14,
    border: "1px solid rgba(56,189,248,0.35)",
    background: "rgba(56,189,248,0.14)",
    color: "white",
    cursor: "pointer",
    fontWeight: 900,
    letterSpacing: 0.5,
    textTransform: "uppercase",
    boxShadow: "0 0 18px rgba(56,189,248,0.10)",
  }}
>
  Anteprima portale
</button>
    
    <button
  onClick={() => setUnionProvisionalExportDialog("export")}
  disabled={!canExportGeneralHtml}
  style={{
    padding: "12px 16px",
    borderRadius: 14,
    border: "1px solid rgba(168,85,247,0.30)",
    background: canExportGeneralHtml
      ? "rgba(168,85,247,0.16)"
      : "rgba(255,255,255,0.06)",
    color: "white",
    cursor: canExportGeneralHtml ? "pointer" : "not-allowed",
    fontWeight: 900,
    letterSpacing: 0.5,
    textTransform: "uppercase",
    boxShadow: canExportGeneralHtml
      ? "0 0 18px rgba(168,85,247,0.10)"
      : "none",
    opacity: canExportGeneralHtml ? 1 : 0.6,
  }}
  title={
    canExportGeneralHtml
      ? "Esporta il portale HTML generale"
      : `Servono almeno 3 leghe HTML pronte (${readyLeagueHtmlCount}/3)`
  }
>
  Esporta HTML generale
</button>

    <button
      onClick={() => htmlFilesInputRef.current?.click()}
      style={{
        padding: "12px 16px",
        borderRadius: 14,
        border: "1px solid rgba(34,197,94,0.30)",
        background: "rgba(34,197,94,0.16)",
        color: "white",
        cursor: "pointer",
        fontWeight: 900,
        letterSpacing: 0.5,
        textTransform: "uppercase",
        boxShadow: "0 0 18px rgba(34,197,94,0.10)",
      }}
    >
      Carica HTML leghe
    </button>

    <button
      onClick={() => setUploadedLeagueHtmls({})}
      style={{
        padding: "12px 16px",
        borderRadius: 14,
        border: "1px solid rgba(239,68,68,0.30)",
        background: "rgba(239,68,68,0.16)",
        color: "white",
        cursor: "pointer",
        fontWeight: 900,
        letterSpacing: 0.5,
        textTransform: "uppercase",
        boxShadow: "0 0 18px rgba(239,68,68,0.10)",
      }}
    >
      Svuota HTML caricati
    </button>
  </div>

  <div
    style={{
      display: "grid",
      gap: 10,
      padding: "12px 14px",
      borderRadius: 14,
      border: "1px solid rgba(255,255,255,0.08)",
      background: "rgba(255,255,255,0.03)",
    }}
  >
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        gap: 10,
        flexWrap: "wrap",
        alignItems: "center",
      }}
    >
      <div
        style={{
          fontSize: 12,
          fontWeight: 900,
          opacity: 0.86,
          textTransform: "uppercase",
          letterSpacing: 0.35,
        }}
      >
        Stato HTML leghe
      </div>

      <div style={{ fontSize: 12, opacity: 0.68 }}>
  Verde = HTML pronto • Oro = lega selezionata • Pronte: <b>{readyLeagueHtmlCount}/3</b>
</div>
    </div>

    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
        gap: 10,
      }}
    >
      {CHAMPIONSHIP_LEAGUES.map((league) => {
  const loaded = !!uploadedLeagueHtmls[league]
  const loading = !!loadingLeagueHtmls[league]
  const isSelected = selectedLeague === league

        return (
          <div
            key={league}
            style={{
              padding: "12px 10px",
              borderRadius: 12,
              border: loading
  ? "1px solid rgba(96,165,250,0.40)"
  : loaded
    ? isSelected
      ? "1px solid rgba(255,215,0,0.45)"
      : "1px solid rgba(34,197,94,0.35)"
    : isSelected
      ? "1px solid rgba(255,215,0,0.35)"
      : "1px solid rgba(255,255,255,0.08)",
              background: loading
  ? "rgba(96,165,250,0.16)"
  : loaded
    ? isSelected
      ? "linear-gradient(180deg, rgba(255,215,0,0.16), rgba(34,197,94,0.10))"
      : "rgba(34,197,94,0.14)"
    : isSelected
      ? "rgba(255,215,0,0.12)"
      : "rgba(255,255,255,0.03)",
              color: "white",
              fontWeight: 900,
              fontSize: 12,
              letterSpacing: 0.4,
              textTransform: "uppercase",
              textAlign: "center",
              boxShadow: isSelected
                ? "0 0 18px rgba(255,215,0,0.10)"
                : loaded
                  ? "0 0 18px rgba(34,197,94,0.10)"
                  : "none",
            }}
            title={
              loaded
                ? `HTML ${league} pronto`
                : `HTML ${league} non ancora pronto`
            }
          >
            {league} {loading ? "⏳" : loaded ? "✅" : "—"}
          </div>
        )
      })}
    </div>
  </div>
</div>
  </div>
)}
<div
  style={{
    position: "fixed",
    left: "-24000px",
    top: 0,
    width: 1920,
    pointerEvents: "none",
    zIndex: -1,
    opacity: 1,
  }}
>
  <div ref={championshipExportTableRef}>
    <ChampionshipTableBlock
  selectedLeague={selectedLeague}
  currentRace={currentRace}
  championshipRacesIncludedLabel={championshipRacesIncludedLabel}
  driverChampionshipByLeague={driverChampionshipByLeague}
  exporting={true}
/>
  </div>
</div>

  {finalCsv && finalRows.length > 0 && (
    <div
      style={{
        borderRadius: 16,
        border: "1px solid rgba(255,255,255,0.10)",
        background: "rgba(0,0,0,0.22)",
        padding: 14,
        display: "grid",
        gap: 12,
        boxShadow: "0 10px 30px rgba(0,0,0,0.20)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ display: "grid", gap: 4 }}>
          <div style={{ fontWeight: 900, opacity: 0.96 }}>
            CSV Extractor Output {hasAnyPenalty ? "(post-penalità)" : ""}
          </div>
          <div style={{ fontSize: 12, opacity: 0.72 }}>
            Output finale pronto per copia, controllo rapido o download.
          </div>
        </div>

        <a
          href={"data:text/csv;charset=utf-8," + encodeURIComponent(finalCsv)}
          download="albixximo_race_extractor.csv"
          style={{
            color: "white",
            textDecoration: "none",
            padding: "10px 14px",
            borderRadius: 12,
            border: "1px solid rgba(255,255,255,0.14)",
            background: "rgba(160,90,255,0.18)",
            fontSize: 13,
            fontWeight: 900,
            letterSpacing: 0.4,
            textTransform: "uppercase",
            boxShadow: "0 0 18px rgba(160,90,255,0.10)",
          }}
        >
          Scarica CSV
        </a>
      </div>

      <div
        style={{
          borderRadius: 14,
          border: "1px solid rgba(255,255,255,0.08)",
          background: "rgba(255,255,255,0.03)",
          padding: 10,
        }}
      >
        <textarea
          value={finalCsv}
          readOnly
          rows={14}
          style={{
            width: "100%",
            borderRadius: 12,
            border: "1px solid rgba(255,255,255,0.10)",
            background: "rgba(0,0,0,0.35)",
            color: "white",
            padding: 12,
            fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
            fontSize: 12,
            lineHeight: 1.45,
            resize: "vertical",
            boxSizing: "border-box",
          }}
        />
      </div>
    </div>
  )}

    <div
    style={{
      borderRadius: 14,
      border: "1px solid rgba(255,255,255,0.10)",
      background: "rgba(0,0,0,0.18)",
      padding: "10px 12px",
    }}
  >
    <LegendBare />
  </div>
</div>
</div>

      {showConfirmSaveLeagueModal && (
  <div
    style={{
      position: "fixed",
      inset: 0,
      background: "rgba(0,0,0,0.72)",
      backdropFilter: "blur(6px)",
      display: "grid",
      placeItems: "center",
      zIndex: 9999,
      padding: 20,
    }}
  >
    <div
      style={{
        width: "100%",
        maxWidth: 560,
        borderRadius: 22,
        border: "1px solid rgba(255,255,255,0.12)",
        background: "linear-gradient(180deg, rgba(18,22,31,0.98), rgba(8,10,15,0.98))",
        boxShadow: "0 20px 80px rgba(0,0,0,0.55)",
        padding: 20,
        display: "grid",
        gap: 16,
      }}
    >
      <div>
        <div style={{ fontSize: 20, fontWeight: 900 }}>
          {pendingSaveLeagueMode === "overwrite" ? "Sovrascrivere lega salvata?" : "Salvare lega nella gara?"}
        </div>
        <div style={{ marginTop: 8, fontSize: 13, opacity: 0.78, lineHeight: 1.45 }}>
          <b>Gara:</b> {currentRace}
          <br />
          <b>Lega:</b> {selectedLeague}
          <br />
          {pendingSaveLeagueMode === "overwrite"
            ? "Esiste già un salvataggio per questa lega nella gara corrente. Verrà sostituito."
            : "La classifica corrente verrà salvata dentro la gara selezionata."}
        </div>
      </div>

      {driverCarMismatches.length > 0 && (
  <div
    style={{
      marginTop: 16,
      padding: 14,
      borderRadius: 14,
      border: "1px solid rgba(239,68,68,0.55)",
      background: "rgba(239,68,68,0.12)",
      color: "#fee2e2",
    }}
  >
    <div
      style={{
        fontWeight: 900,
        fontSize: 13,
        marginBottom: 8,
        textTransform: "uppercase",
        letterSpacing: 0.5,
      }}
    >
      ⚠ Vettura non conforme
    </div>

    {driverCarMismatches.map((item) => (
      <div
        key={`${item.pilot}-${item.currentCar}`}
        style={{
          fontSize: 12,
          lineHeight: 1.5,
          marginTop: 6,
        }}
      >
        <b>{item.pilot}</b>
<br />
Vettura registrata: <b>{item.lockedCar}</b>
<br />
Vettura rilevata: <b>{item.currentCar}</b>

<div style={{ marginTop: 10 }}>
  <button
    type="button"
    onClick={() => {
      const row = finalRows.find(
        (r) => String(r.pilota || "").trim() === item.pilot
      )

      if (!row) return

      applyLockedCarToDriver(
        row.sourcePosGara,
        item.lockedCar
      )
    }}
    style={{
      padding: "8px 12px",
      borderRadius: 10,
      border: "1px solid rgba(34,197,94,0.35)",
      background: "rgba(34,197,94,0.16)",
      color: "white",
      cursor: "pointer",
      fontSize: 11,
      fontWeight: 900,
      textTransform: "uppercase",
      letterSpacing: 0.4,
    }}
  >
    Usa vettura registrata
  </button>
</div>
      </div>
    ))}
  </div>
)}
      
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, flexWrap: "wrap" }}>
        <button
          onClick={() => setShowConfirmSaveLeagueModal(false)}
          style={{
            padding: "12px 16px",
            borderRadius: 14,
            border: "1px solid rgba(255,255,255,0.14)",
            background: "rgba(255,255,255,0.06)",
            color: "white",
            cursor: "pointer",
            fontWeight: 900,
            textTransform: "uppercase",
            letterSpacing: 0.5,
          }}
        >
          Annulla
        </button>

        <button
          onClick={confirmSaveCurrentLeague}
          style={{
            padding: "12px 16px",
            borderRadius: 14,
            border:
              pendingSaveLeagueMode === "overwrite"
                ? "1px solid rgba(245,158,11,0.30)"
                : "1px solid rgba(34,197,94,0.30)",
            background:
              pendingSaveLeagueMode === "overwrite"
                ? "rgba(245,158,11,0.20)"
                : "rgba(34,197,94,0.20)",
            color: "white",
            cursor: "pointer",
            fontWeight: 900,
            textTransform: "uppercase",
            letterSpacing: 0.5,
          }}
        >
          {pendingSaveLeagueMode === "overwrite" ? "Sovrascrivi" : "Salva"}
        </button>
      </div>
    </div>
  </div>
)}
      
      {showSaveLeagueSuccessModal && (
  <div
    style={{
      position: "fixed",
      inset: 0,
      background: "rgba(0,0,0,0.72)",
      backdropFilter: "blur(6px)",
      display: "grid",
      placeItems: "center",
      zIndex: 9999,
      padding: 20,
    }}
  >
    <div
      style={{
        width: "100%",
        maxWidth: 560,
        borderRadius: 22,
        border: "1px solid rgba(255,255,255,0.12)",
        background: "linear-gradient(180deg, rgba(18,22,31,0.98), rgba(8,10,15,0.98))",
        boxShadow: "0 20px 80px rgba(0,0,0,0.55)",
        padding: 20,
        display: "grid",
        gap: 16,
      }}
    >
      <div>
        <div style={{ fontSize: 20, fontWeight: 900 }}>
          {lastSaveLeagueMode === "overwrite" ? "Lega sovrascritta con successo" : "Lega salvata con successo"}
        </div>

        <div style={{ marginTop: 8, fontSize: 13, opacity: 0.78, lineHeight: 1.45 }}>
          <b>Gara:</b> {currentRace}
          <br />
          <b>Lega:</b> {lastSavedLeagueName || selectedLeague}
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <button
          onClick={() => setShowSaveLeagueSuccessModal(false)}
          style={{
            padding: "12px 16px",
            borderRadius: 14,
            border: "1px solid rgba(34,197,94,0.30)",
            background: "rgba(34,197,94,0.20)",
            color: "white",
            cursor: "pointer",
            fontWeight: 900,
            textTransform: "uppercase",
            letterSpacing: 0.5,
          }}
        >
          Ok
        </button>
      </div>
    </div>
  </div>
)}
      
      {showConfirmResetRaceModal && (
  <div
    style={{
      position: "fixed",
      inset: 0,
      background: "rgba(0,0,0,0.72)",
      backdropFilter: "blur(6px)",
      display: "grid",
      placeItems: "center",
      zIndex: 9999,
      padding: 20,
    }}
  >
    <div
      style={{
        width: "100%",
        maxWidth: 560,
        borderRadius: 22,
        border: "1px solid rgba(255,255,255,0.12)",
        background: "linear-gradient(180deg, rgba(18,22,31,0.98), rgba(8,10,15,0.98))",
        boxShadow: "0 20px 80px rgba(0,0,0,0.55)",
        padding: 20,
        display: "grid",
        gap: 16,
      }}
    >
      <div>
        <div style={{ fontSize: 20, fontWeight: 900 }}>
          Sei sicuro di voler cancellare tutte le Lobby di questa gara?
        </div>
        <div style={{ marginTop: 8, fontSize: 13, opacity: 0.78, lineHeight: 1.45 }}>
          <b>Gara:</b> {currentRace}
          <br />
          Verranno eliminati tutti i risultati salvati di tutti i Rank e di tutte le Lobby relativi a questa gara.
<br />
I piloti previsti assegnati alle Lobby resteranno invariati.
<br />
La schermata corrente tornerà pulita, come un reset locale.
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, flexWrap: "wrap" }}>
        <button
          onClick={() => setShowConfirmResetRaceModal(false)}
          style={{
            padding: "12px 16px",
            borderRadius: 14,
            border: "1px solid rgba(255,255,255,0.14)",
            background: "rgba(255,255,255,0.06)",
            color: "white",
            cursor: "pointer",
            fontWeight: 900,
            textTransform: "uppercase",
            letterSpacing: 0.5,
          }}
        >
          Annulla
        </button>

        <button
          onClick={() => {
            resetAllLeaguesInCurrentRace()
            setShowConfirmResetRaceModal(false)
          }}
          style={{
            padding: "12px 16px",
            borderRadius: 14,
            border: "1px solid rgba(245,158,11,0.30)",
            background: "rgba(245,158,11,0.20)",
            color: "white",
            cursor: "pointer",
            fontWeight: 900,
            textTransform: "uppercase",
            letterSpacing: 0.5,
          }}
        >
          Conferma reset
        </button>
      </div>
    </div>
  </div>
)}
      
    {activeUnknownDriver && (
  <div
    style={{
      position: "fixed",
      inset: 0,
      background: "rgba(0,0,0,0.72)",
      backdropFilter: "blur(6px)",
      display: "grid",
      placeItems: "center",
      zIndex: 10000,
      padding: 20,
    }}
  >
    <div
      style={{
        width: "100%",
        maxWidth: 760,
        borderRadius: 22,
        border: "1px solid rgba(255,255,255,0.12)",
        background: "linear-gradient(180deg, rgba(18,22,31,0.98), rgba(8,10,15,0.98))",
        boxShadow: "0 20px 80px rgba(0,0,0,0.55)",
        padding: 20,
        display: "grid",
        gap: 16,
      }}
    >
      <div>
        <div style={{ fontSize: 22, fontWeight: 900 }}>
          Nome non riconosciuto
        </div>

        <div style={{ marginTop: 8, fontSize: 13, opacity: 0.82, lineHeight: 1.5 }}>
          Ho letto <b>{activeUnknownDriver.rawName}</b> nella lega <b>{activeUnknownDriver.league}</b>, ma
non ho trovato un'associazione sicura tra i piloti previsti della lobby.
        </div>

        {activeUnknownDriver.suggestedOfficialName ? (
          <div style={{ marginTop: 8, fontSize: 12, opacity: 0.72 }}>
            Suggerimento migliore: <b>{activeUnknownDriver.suggestedOfficialName}</b> • score{" "}
            <b>{activeUnknownDriver.suggestedScore.toFixed(2)}</b>
          </div>
        ) : null}
      </div>

      <div style={{ display: "grid", gap: 8 }}>
        <label
          style={{
            fontSize: 12,
            opacity: 0.82,
            textTransform: "uppercase",
            fontWeight: 900,
          }}
        >
          Pilota previsto nella lobby
        </label>

        <select
          value={
            unknownDriverSelections[activeUnknownDriver.id] ??
            activeUnknownDriver.suggestedOfficialName ??
            ""
          }
          onChange={(e) =>
            setUnknownDriverSelections((prev) => ({
              ...prev,
              [activeUnknownDriver.id]: e.target.value,
            }))
          }
          style={{
            width: "100%",
            padding: "12px 14px",
            borderRadius: 12,
            border: "1px solid rgba(255,255,255,0.14)",
            background: "rgba(0,0,0,0.26)",
            color: "white",
          }}
        >
          <option value="" style={{ background: "#11151d", color: "white" }}>
            Seleziona pilota...
          </option>

          {(
  expectedLobbyDrivers.length > 0
    ? expectedLobbyDrivers
    : (workbenchDriverLeagueMap[activeUnknownDriver.league] || [])
).map((pilot) => (
  <option
    key={`${activeUnknownDriver.id}-${pilot}`}
    value={pilot}
    style={{ background: "#11151d", color: "white" }}
  >
    {pilot}
  </option>
))}
        </select>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: 12,
        }}
      >
        <button
  onClick={() => {
    const selectedOfficial =
      unknownDriverSelections[activeUnknownDriver.id] ||
      activeUnknownDriver.suggestedOfficialName

    if (!selectedOfficial) return

    saveDriverAliasForLeague(
      activeUnknownDriver.league,
      activeUnknownDriver.rawName,
      selectedOfficial
    )
    setRows((prev) => {
  const rawKey = normalizeDriverLookupName(activeUnknownDriver.rawName)

  const renamedRows = prev.map((row: ExtractRow) => {
    const rowKey = normalizeDriverLookupName(row.pilota)

    if (rowKey !== rawKey) return row

    return {
      ...row,
      pilota: selectedOfficial,
    }
  })

  return applyQualiRaceAliasToRows(
    renamedRows,
    qualiRows,
    activeUnknownDriver.rawName,
    selectedOfficial
  )
})

    setUnknownDriverSelections((prev) => {
      const next = { ...prev }
      delete next[activeUnknownDriver.id]
      return next
    })
  }}
          style={{
            padding: "12px 16px",
            borderRadius: 14,
            border: "1px solid rgba(34,197,94,0.30)",
            background: "rgba(34,197,94,0.20)",
            color: "white",
            cursor: "pointer",
            fontWeight: 900,
            textTransform: "uppercase",
            letterSpacing: 0.5,
          }}
        >
          Salva come alias
        </button>

        <button
  onClick={() => {
    const selectedOfficial =
      unknownDriverSelections[activeUnknownDriver.id] ||
      activeUnknownDriver.suggestedOfficialName

    if (!selectedOfficial) return

const leagueToOpen = activeUnknownDriver.league

// Chiude questo popup e lo considera già gestito
setDismissedUnknownDriverIds((prev) =>
  prev.includes(activeUnknownDriver.id)
    ? prev
    : [...prev, activeUnknownDriver.id]
)

// Apre il cassetto piloti
setDrawerOpen(true)

    // Evidenzia il pilota da correggere
    setHighlightDrawerPilot(selectedOfficial)

    // Chiude la selezione OCR
    setUnknownDriverSelections((prev) => {
      const next = { ...prev }
      delete next[activeUnknownDriver.id]
      return next
    })

    // Dopo l'apertura del cassetto va direttamente sul pilota
    setTimeout(() => {
      const element = document.getElementById(
        `drawer-pilot-${leagueToOpen}-${normalizeDriverNameForChampionship(
          selectedOfficial
        )}`
      )

      if (element) {
        element.scrollIntoView({
          behavior: "smooth",
          block: "center",
        })
      }
    }, 200)

    // Mantiene il pilota evidenziato per 5 secondi
    setTimeout(() => {
      setHighlightDrawerPilot(null)
    }, 5000)
  }}
  style={{
    padding: "12px 16px",
    borderRadius: 14,
    border: "1px solid rgba(160,90,255,0.35)",
    background: "rgba(160,90,255,0.20)",
    color: "white",
    cursor: "pointer",
    fontWeight: 900,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  }}
>
  Correggi ID GT7
</button>


<button
  onClick={() => {
    setDismissedUnknownDriverIds((prev) =>
      prev.includes(activeUnknownDriver.id)
        ? prev
        : [...prev, activeUnknownDriver.id]
    )
  }}
  style={{
    gridColumn: "1 / -1",
    padding: "12px 16px",
    borderRadius: 14,
    border: "1px solid rgba(245,158,11,0.40)",
    background: "rgba(245,158,11,0.15)",
    color: "white",
    cursor: "pointer",
    fontWeight: 900,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  }}
>
  Prosegui senza associare
</button>


      </div>

      <div style={{ fontSize: 12, opacity: 0.7, lineHeight: 1.45 }}>
  <b>Alias</b>: quando l’OCR legge questo nome, verrà ricondotto al pilota ufficiale scelto.
</div>
    </div>
  </div>
)}
      
      {showProvisionalExportModal && (
  <div
    style={{
      position: "fixed",
      inset: 0,
      zIndex: 9999,
      background: "rgba(0,0,0,0.78)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: 20,
    }}
  >
    <div
      style={{
        width: "100%",
        maxWidth: 480,
        padding: 28,
        borderRadius: 20,
        border: "1px solid rgba(255,215,0,0.35)",
        background: "#11121a",
        color: "white",
        boxShadow: "0 0 45px rgba(255,215,0,0.12)",
      }}
    >
      <h2 style={{ marginTop: 0, color: "#ffdf80" }}>
        ESPORTA CLASSIFICHE PROVVISORIE
      </h2>

      <p style={{ opacity: 0.75, fontSize: 13 }}>
        Seleziona la gara e il giorno per preparare le classifiche
        provvisorie delle lobby.
      </p>

      <div style={{ display: "grid", gap: 16, marginTop: 24 }}>
        <label style={{ display: "grid", gap: 8 }}>
          <strong>GARA</strong>
          <select
            value={provisionalExportRace}
            onChange={(e) =>
              setProvisionalExportRace(Number(e.target.value))
            }
            style={{
              padding: 12,
              borderRadius: 10,
              background: "#20212c",
              color: "white",
              border: "1px solid rgba(255,255,255,0.2)",
            }}
          >
            {[1, 2, 3, 4, 5].map((race) => (
              <option key={race} value={race}>
                Gara {race}
              </option>
            ))}
          </select>
        </label>

        <label style={{ display: "grid", gap: 8 }}>
          <strong>GIORNO</strong>
          <select
            value={provisionalExportDay}
            onChange={(e) =>
              setProvisionalExportDay(e.target.value)
            }
            style={{
              padding: 12,
              borderRadius: 10,
              background: "#20212c",
              color: "white",
              border: "1px solid rgba(255,255,255,0.2)",
            }}
          >
            <option value="lunedi">Lunedì</option>
            <option value="martedi">Martedì</option>
            <option value="mercoledi">Mercoledì</option>
            <option value="giovedi">Giovedì</option>
            <option value="venerdi">Venerdì</option>
          </select>
        </label>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          gap: 12,
          marginTop: 28,
        }}
      >
        <button
          type="button"
          onClick={() => setShowProvisionalExportModal(false)}
          style={{
            padding: "12px 18px",
            borderRadius: 12,
            background: "#292a35",
            color: "white",
            border: "1px solid rgba(255,255,255,0.15)",
            cursor: "pointer",
          }}
        >
          ANNULLA
        </button>

        <button
  type="button"
  onClick={generateProvisionalZip}
  disabled={exporting}
  style={{
    padding: "12px 18px",
    borderRadius: 12,
    background: "rgba(255,215,0,0.15)",
    color: "#ffdf80",
    border: "1px solid rgba(255,215,0,0.35)",
    opacity: exporting ? 0.55 : 1,
    cursor: exporting ? "not-allowed" : "pointer",
    fontWeight: 900,
  }}
>
  {exporting ? "GENERAZIONE IN CORSO..." : "GENERA ZIP"}
</button>

      </div>

      {/* ESPORTAZIONE SINGOLA LOBBY */}
      <div
        style={{
          marginTop: 24,
          paddingTop: 20,
          borderTop: "1px solid rgba(255,255,255,0.15)",
        }}
      >
        <strong style={{ color: "#ffdf80" }}>
          OPPURE SCARICA UNA SINGOLA LOBBY
        </strong>

        <label
          style={{
            display: "grid",
            gap: 8,
            marginTop: 16,
          }}
        >
          <strong>LOBBY</strong>

          <select
            value={provisionalExportLobby}
            onChange={(e) => setProvisionalExportLobby(e.target.value)}
            disabled={exporting}
            style={{
              padding: 12,
              borderRadius: 10,
              background: "#20212c",
              color: "white",
              border: "1px solid rgba(255,255,255,0.2)",
            }}
          >
            {Array.from({ length: 36 }, (_, i) => `A${i + 1}`).map(
              (lobby) => (
                <option key={lobby} value={lobby}>
                  {`A${String(Number(lobby.slice(1))).padStart(2, "0")}`}
                </option>
              )
            )}
          </select>
        </label>

        <button
          type="button"
          onClick={downloadSingleProvisionalPng}
          disabled={exporting}
          style={{
            display: "block",
            marginTop: 16,
            marginLeft: "auto",
            padding: "12px 18px",
            borderRadius: 12,
            background: "rgba(255,215,0,0.15)",
            color: "#ffdf80",
            border: "1px solid rgba(255,215,0,0.35)",
            opacity: exporting ? 0.55 : 1,
            cursor: exporting ? "not-allowed" : "pointer",
            fontWeight: 900,
          }}
        >
          {exporting ? "GENERAZIONE IN CORSO..." : "SCARICA PNG"}
        </button>
      </div>

    </div>
  </div>
)}
      
      {showDefinitiveExportModal && (
  <div
    style={{
      position: "fixed",
      inset: 0,
      zIndex: 9999,
      background: "rgba(0,0,0,0.78)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: 20,
    }}
  >
    <div
      style={{
        width: "100%",
        maxWidth: 480,
        padding: 28,
        borderRadius: 20,
        border: "1px solid rgba(255,215,0,0.35)",
        background: "#11121a",
        color: "white",
        boxShadow: "0 0 45px rgba(255,215,0,0.12)",
      }}
    >
      <h2 style={{ marginTop: 0, color: "#ffdf80" }}>
        ESPORTA CLASSIFICHE DEFINITIVE
      </h2>

      <p style={{ opacity: 0.75, fontSize: 13 }}>
        Seleziona la gara e la lega per esportare in un unico ZIP
        tutte le lobby salvate, con la grafica dei PNG definitivi.
      </p>

      <div style={{ display: "grid", gap: 16, marginTop: 24 }}>
        <label style={{ display: "grid", gap: 8 }}>
          <strong>GARA</strong>
          <select
            value={definitiveExportRace}
            onChange={(e) =>
              setDefinitiveExportRace(Number(e.target.value))
            }
            style={{
              padding: 12,
              borderRadius: 10,
              background: "#20212c",
              color: "white",
              border: "1px solid rgba(255,255,255,0.2)",
            }}
          >
            {[1, 2, 3, 4, 5].map((race) => (
              <option key={race} value={race}>
                Gara {race}
              </option>
            ))}
          </select>
        </label>

        <label style={{ display: "grid", gap: 8 }}>
          <strong>LEGA</strong>
          <select
            value={definitiveExportLeague}
            onChange={(e) =>
              setDefinitiveExportLeague(
                e.target.value as ChampionshipLeagueKey
              )
            }
            style={{
              padding: 12,
              borderRadius: 10,
              background: "#20212c",
              color: "white",
              border: "1px solid rgba(255,255,255,0.2)",
            }}
          >
            {UNION_RANKS.map((league) => (
              <option key={league} value={league}>
                {league}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          gap: 12,
          marginTop: 28,
        }}
      >
        <button
          type="button"
          onClick={() => setShowDefinitiveExportModal(false)}
          disabled={exporting}
          style={{
            padding: "12px 18px",
            borderRadius: 12,
            background: "#292a35",
            color: "white",
            border: "1px solid rgba(255,255,255,0.15)",
            cursor: "pointer",
          }}
        >
          ANNULLA
        </button>

        <button
          type="button"
          onClick={generateDefinitiveZip}
          disabled={exporting}
          style={{
            padding: "12px 18px",
            borderRadius: 12,
            background: "rgba(255,215,0,0.15)",
            color: "#ffdf80",
            border: "1px solid rgba(255,215,0,0.35)",
            opacity: exporting ? 0.55 : 1,
            cursor: exporting ? "not-allowed" : "pointer",
            fontWeight: 900,
          }}
        >
          {exporting ? "GENERAZIONE IN CORSO..." : "GENERA ZIP"}
        </button>
      </div>
    </div>
  </div>
)}
      
      {showExportModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.72)",
            backdropFilter: "blur(6px)",
            display: "grid",
            placeItems: "center",
            zIndex: 9999,
            padding: 20,
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 720,
              borderRadius: 22,
              border: "1px solid rgba(255,255,255,0.12)",
              background: "linear-gradient(180deg, rgba(18,22,31,0.98), rgba(8,10,15,0.98))",
              boxShadow: "0 20px 80px rgba(0,0,0,0.55)",
              padding: 20,
              display: "grid",
              gap: 16,
            }}
          >
            <div>
              <div style={{ fontSize: 20, fontWeight: 900 }}>
  {pendingHeaderExportType === "championship-html"
    ? "Personalizza intestazione HTML classifica"
    : "Personalizza intestazione PNG"}
</div>
              <div style={{ marginTop: 6, fontSize: 13, opacity: 0.76 }}>
  {pendingHeaderExportType === "championship-html"
    ? "Personalizzi l’intestazione della classifica generale esportata in HTML."
    : "Modifichi solo il contenuto dei testi. Font, dimensioni e stile restano invariati."}
</div>
            </div>

            <div style={{ display: "grid", gap: 12 }}>
              <div style={{ display: "grid", gap: 6 }}>
                <label style={{ fontSize: 12, opacity: 0.82, textTransform: "uppercase", fontWeight: 900 }}>
                  Titolo principale
                </label>
                <input
                  value={exportTextsDraft.mainTitle}
                  onChange={(e) => setExportTextsDraft((prev) => ({ ...prev, mainTitle: e.target.value }))}
                  style={{
                    width: "100%",
                    padding: "12px 14px",
                    borderRadius: 12,
                    border: "1px solid rgba(255,255,255,0.14)",
                    background: "rgba(0,0,0,0.26)",
                    color: "white",
                  }}
                />
              </div>

              <div style={{ display: "grid", gap: 6 }}>
                <label style={{ fontSize: 12, opacity: 0.82, textTransform: "uppercase", fontWeight: 900 }}>
                  Testo accanto
                </label>
                <input
                  value={exportTextsDraft.sideLabel}
                  onChange={(e) => setExportTextsDraft((prev) => ({ ...prev, sideLabel: e.target.value }))}
                  style={{
                    width: "100%",
                    padding: "12px 14px",
                    borderRadius: 12,
                    border: "1px solid rgba(255,255,255,0.14)",
                    background: "rgba(0,0,0,0.26)",
                    color: "white",
                  }}
                />
              </div>

              <div style={{ display: "grid", gap: 6 }}>
                <label style={{ fontSize: 12, opacity: 0.82, textTransform: "uppercase", fontWeight: 900 }}>
                  Testo piccolo sotto
                </label>
                <input
                  value={exportTextsDraft.subtitle}
                  onChange={(e) => setExportTextsDraft((prev) => ({ ...prev, subtitle: e.target.value }))}
                  style={{
                    width: "100%",
                    padding: "12px 14px",
                    borderRadius: 12,
                    border: "1px solid rgba(255,255,255,0.14)",
                    background: "rgba(0,0,0,0.26)",
                    color: "white",
                  }}
                />
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, flexWrap: "wrap" }}>
              <button
                onClick={() => setShowExportModal(false)}
                style={{
                  padding: "12px 16px",
                  borderRadius: 14,
                  border: "1px solid rgba(255,255,255,0.14)",
                  background: "rgba(255,255,255,0.06)",
                  color: "white",
                  cursor: "pointer",
                  fontWeight: 900,
                  textTransform: "uppercase",
                  letterSpacing: 0.5,
                }}
              >
                Annulla
              </button>

              <button
                onClick={confirmHeaderExport}
                style={{
                  padding: "12px 16px",
                  borderRadius: 14,
                  border: "1px solid rgba(160,90,255,0.30)",
                  background: "rgba(160,90,255,0.20)",
                  color: "white",
                  cursor: "pointer",
                  fontWeight: 900,
                  textTransform: "uppercase",
                  letterSpacing: 0.5,
                  boxShadow: "0 0 22px rgba(160,90,255,0.12)",
                }}
              >
                {pendingHeaderExportType === "championship-html"
  ? "Esporta HTML"
  : "Esporta PNG"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showMovementCreatedModal && (
  <div
    style={{
      position: "fixed",
      inset: 0,
      background: "rgba(0,0,0,0.72)",
      backdropFilter: "blur(6px)",
      display: "grid",
      placeItems: "center",
      zIndex: 9999,
      padding: 20,
    }}
  >
    <div
      style={{
        width: "100%",
        maxWidth: 520,
        borderRadius: 22,
        border: "1px solid rgba(255,255,255,0.12)",
        background:
          "linear-gradient(180deg, rgba(18,22,31,0.98), rgba(8,10,15,0.98))",
        boxShadow: "0 20px 80px rgba(0,0,0,0.55)",
        padding: 20,
        display: "grid",
        gap: 16,
      }}
    >
      <div>
        <div style={{ fontSize: 20, fontWeight: 900 }}>
          Movimento registrato
        </div>

        <div style={{ marginTop: 8, fontSize: 13, opacity: 0.78, lineHeight: 1.45 }}>
  {lastCreatedMovementText || "È stata creata una nuova voce nella tabella dei movimenti del round."}
</div>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
        <button
          onClick={() => setShowMovementCreatedModal(false)}
          style={{
            padding: "10px 14px",
            borderRadius: 12,
            border: "1px solid rgba(255,255,255,0.14)",
            background: "rgba(255,255,255,0.06)",
            color: "white",
            cursor: "pointer",
            fontWeight: 900,
            textTransform: "uppercase",
          }}
        >
          Visualizza
        </button>

        <button
  onClick={() => {
  setShowMovementCreatedModal(false)
  setShowApplyLastMovementModal(true)
}}
  style={{
    padding: "10px 14px",
    borderRadius: 12,
    border: "1px solid rgba(34,197,94,0.30)",
    background: "rgba(34,197,94,0.20)",
    color: "white",
    cursor: "pointer",
    fontWeight: 900,
    textTransform: "uppercase",
  }}
>
  Applica al cassetto
</button>
      </div>
    </div>
  </div>
)}
    
      {showApplyMovementsModal && (
  <div
    style={{
      position: "fixed",
      inset: 0,
      background: "rgba(0,0,0,0.72)",
      backdropFilter: "blur(6px)",
      display: "grid",
      placeItems: "center",
      zIndex: 9999,
      padding: 20,
    }}
  >
    <div
      style={{
        width: "100%",
        maxWidth: 520,
        borderRadius: 22,
        border: "1px solid rgba(255,255,255,0.12)",
        background:
          "linear-gradient(180deg, rgba(18,22,31,0.98), rgba(8,10,15,0.98))",
        boxShadow: "0 20px 80px rgba(0,0,0,0.55)",
        padding: 20,
        display: "grid",
        gap: 16,
      }}
    >
      <div>
        <div style={{ fontSize: 20, fontWeight: 900 }}>
          Applicare movimenti al cassetto?
        </div>

        <div
  style={{
    marginTop: 8,
    fontSize: 13,
    opacity: 0.78,
    lineHeight: 1.45,
    whiteSpace: "pre-line",
  }}
>
  {movementSummaryText || "Stiamo applicando i movimenti selezionati."}
</div>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
        <button
          onClick={() => setShowApplyMovementsModal(false)}
          style={{
            padding: "10px 14px",
            borderRadius: 12,
            border: "1px solid rgba(255,255,255,0.14)",
            background: "rgba(255,255,255,0.06)",
            color: "white",
            cursor: "pointer",
            fontWeight: 900,
            textTransform: "uppercase",
          }}
        >
          Annulla
        </button>

        <button
          onClick={() => {
            applyCurrentRoundMovementsToDrawer()
            setShowApplyMovementsModal(false)
          }}
          style={{
            padding: "10px 14px",
            borderRadius: 12,
            border: "1px solid rgba(34,197,94,0.30)",
            background: "rgba(34,197,94,0.20)",
            color: "white",
            cursor: "pointer",
            fontWeight: 900,
            textTransform: "uppercase",
          }}
        >
          Conferma
        </button>
      </div>
    </div>
  </div>
)}

      {showApplyLastMovementModal && (
  <div
    style={{
      position: "fixed",
      inset: 0,
      background: "rgba(0,0,0,0.72)",
      backdropFilter: "blur(6px)",
      display: "grid",
      placeItems: "center",
      zIndex: 9999,
      padding: 20,
    }}
  >
    <div
      style={{
        width: "100%",
        maxWidth: 520,
        borderRadius: 22,
        border: "1px solid rgba(255,255,255,0.12)",
        background:
          "linear-gradient(180deg, rgba(18,22,31,0.98), rgba(8,10,15,0.98))",
        boxShadow: "0 20px 80px rgba(0,0,0,0.55)",
        padding: 20,
        display: "grid",
        gap: 16,
      }}
    >
      <div>
        <div style={{ fontSize: 20, fontWeight: 900 }}>
          Applicare questo movimento al cassetto?
        </div>

        <div style={{ marginTop: 8, fontSize: 13, opacity: 0.78, lineHeight: 1.45 }}>
          {lastCreatedMovementText || "Stiamo applicando il movimento appena creato."}
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
        <button
          onClick={() => setShowApplyLastMovementModal(false)}
          style={{
            padding: "10px 14px",
            borderRadius: 12,
            border: "1px solid rgba(255,255,255,0.14)",
            background: "rgba(255,255,255,0.06)",
            color: "white",
            cursor: "pointer",
            fontWeight: 900,
            textTransform: "uppercase",
          }}
        >
          Annulla
        </button>

        <button
          onClick={() => {
  if (lastCreatedMovement) {
    applySingleMovementToDrawer(lastCreatedMovement)
  }

  setLastCreatedMovement(null)
  setShowApplyLastMovementModal(false)
}}
          style={{
            padding: "10px 14px",
            borderRadius: 12,
            border: "1px solid rgba(34,197,94,0.30)",
            background: "rgba(34,197,94,0.20)",
            color: "white",
            cursor: "pointer",
            fontWeight: 900,
            textTransform: "uppercase",
          }}
        >
          Conferma
        </button>
      </div>
    </div>
  </div>
)}

      {showPilotModal && (
  <div
    style={{
      position: "fixed",
      inset: 0,
      background: "rgba(0,0,0,0.72)",
      backdropFilter: "blur(6px)",
      display: "grid",
      placeItems: "center",
      zIndex: 9999,
      padding: 20,
    }}
  >
    <div
      style={{
        width: "100%",
        maxWidth: 1100,
        borderRadius: 22,
        border: "1px solid rgba(255,255,255,0.12)",
        background: "linear-gradient(180deg, rgba(18,22,31,0.98), rgba(8,10,15,0.98))",
        boxShadow: "0 20px 80px rgba(0,0,0,0.55)",
        padding: 20,
        display: "grid",
        gap: 16,
      }}
    >
      <div>
        <div style={{ fontSize: 22, fontWeight: 900 }}>Correzione Pilota Manuale</div>
        <div style={{ marginTop: 6, fontSize: 13, opacity: 0.76 }}>
          Modifica manualmente il nome pilota. Le correzioni verranno applicate a tabella, DG, CSV e PNG.
        </div>
      </div>

      <div
        style={{
          borderRadius: 16,
          border: "1px solid rgba(255,255,255,0.10)",
          background: "rgba(0,0,0,0.22)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            maxHeight: "60vh",
            overflowY: "auto",
            overflowX: "hidden",
          }}
        >
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              tableLayout: "fixed",
            }}
          >
            <thead
              style={{
                position: "sticky",
                top: 0,
                zIndex: 2,
                background: "rgba(10,12,18,0.96)",
                backdropFilter: "blur(10px)",
              }}
            >
              <tr>
                <th style={{ padding: "12px", textAlign: "left", fontSize: 12, opacity: 0.8, width: 100 }}>
                  Pos
                </th>
                <th style={{ padding: "12px", textAlign: "left", fontSize: 12, opacity: 0.8, width: 320 }}>
                  Pilota OCR
                </th>
                <th style={{ padding: "12px", textAlign: "left", fontSize: 12, opacity: 0.8 }}>
                  Pilota corretto
                </th>
              </tr>
            </thead>

            <tbody>
              {displayRows.map((row) => {
                const currentValue = String(manualPilotDraft[row.sourcePosGara] ?? "").trim()
                const originalValue = String(row.pilota ?? "").trim()
                const changed = currentValue !== originalValue

                return (
                  <tr
                    key={`manual-pilot-${row.sourcePosGara}`}
                    style={{
                      background: changed
                        ? "linear-gradient(90deg, rgba(160,90,255,0.10), rgba(255,255,255,0.02))"
                        : "transparent",
                    }}
                  >
                    <td
                      style={{
                        padding: "12px",
                        borderBottom: "1px solid rgba(255,255,255,0.08)",
                      }}
                    >
                      <PosBadge pos={row.posGara} />
                    </td>

                    <td
                      style={{
                        padding: "12px",
                        borderBottom: "1px solid rgba(255,255,255,0.08)",
                        color: "rgba(255,255,255,0.86)",
                        fontWeight: 700,
                      }}
                    >
                      {row.pilota || "-"}
                    </td>

                    <td
  style={{
    padding: "12px",
    borderBottom: "1px solid rgba(255,255,255,0.08)",
  }}
>
  <div style={{ display: "grid", gap: 8 }}>
    <input
      value={manualPilotDraft[row.sourcePosGara] ?? ""}
      onChange={(e) =>
        setManualPilotDraft((prev) => ({
          ...prev,
          [row.sourcePosGara]: e.target.value,
        }))
      }
      placeholder="Correggi nome pilota"
      style={{
        width: "100%",
        padding: "10px 12px",
        borderRadius: 10,
        border: changed
          ? "1px solid rgba(160,90,255,0.30)"
          : "1px solid rgba(255,255,255,0.14)",
        background: "rgba(0,0,0,0.24)",
        color: "white",
        boxSizing: "border-box",
      }}
    />

    <select
      defaultValue=""
      onChange={(e) => {
        const selected = e.target.value
        if (!selected) return

        const currentKey = row.sourcePosGara

        const otherRow = displayRows.find(
          (candidate) =>
            candidate.sourcePosGara !== currentKey &&
            String(candidate.pilota ?? "").trim() === selected
        )

        if (!otherRow) {
          e.currentTarget.value = ""
          return
        }

        const otherKey = otherRow.sourcePosGara

        const nextDraft: Record<number, string> = {}

        for (const r of displayRows) {
          nextDraft[r.sourcePosGara] = String(r.pilota ?? "").trim()
        }

        const currentPilot = nextDraft[currentKey]
        const otherPilot = nextDraft[otherKey]

        nextDraft[currentKey] = otherPilot
        nextDraft[otherKey] = currentPilot

        const cleaned: Record<number, string> = {}

        for (const baseRow of previewRows) {
          const draftValue = String(nextDraft[baseRow.sourcePosGara] ?? "").trim()
          const originalValue = String(baseRow.pilota ?? "").trim()

          if (draftValue !== originalValue) {
            cleaned[baseRow.sourcePosGara] = draftValue
          }
        }

        setManualPilotOverrides(cleaned)
        setManualPilotDraft({})
        setShowPilotModal(false)

        e.currentTarget.value = ""
      }}
      style={{
        width: "100%",
        padding: "10px 12px",
        borderRadius: 10,
        border: "1px solid rgba(255,255,255,0.14)",
        background: "rgba(0,0,0,0.24)",
        color: "white",
        boxSizing: "border-box",
      }}
    >
      <option value="" style={{ background: "#11151d", color: "white" }}>
        Scambia con...
      </option>

      {displayRows
        .filter((candidate) => candidate.sourcePosGara !== row.sourcePosGara)
        .map((candidate) => (
          <option
            key={`pilot-option-${row.sourcePosGara}-${candidate.sourcePosGara}`}
            value={candidate.pilota}
            style={{ background: "#11151d", color: "white" }}
          >
            {candidate.pilota}
          </option>
        ))}
    </select>
  </div>
</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, flexWrap: "wrap" }}>
        <button
          onClick={() => setShowPilotModal(false)}
          style={{
            padding: "12px 16px",
            borderRadius: 14,
            border: "1px solid rgba(255,255,255,0.14)",
            background: "rgba(255,255,255,0.06)",
            color: "white",
            cursor: "pointer",
            fontWeight: 900,
            textTransform: "uppercase",
            letterSpacing: 0.5,
          }}
        >
          Chiudi
        </button>

        <button
          onClick={resetPilotCorrections}
          style={{
            padding: "12px 16px",
            borderRadius: 14,
            border: "1px solid rgba(255,255,255,0.14)",
            background: "rgba(255,255,255,0.06)",
            color: "white",
            cursor: "pointer",
            fontWeight: 900,
            textTransform: "uppercase",
            letterSpacing: 0.5,
          }}
        >
          Reset
        </button>

        <button
          onClick={applyPilotCorrections}
          style={{
            padding: "12px 16px",
            borderRadius: 14,
            border: "1px solid rgba(160,90,255,0.30)",
            background: "rgba(160,90,255,0.20)",
            color: "white",
            cursor: "pointer",
            fontWeight: 900,
            textTransform: "uppercase",
            letterSpacing: 0.5,
            boxShadow: "0 0 22px rgba(160,90,255,0.12)",
          }}
        >
          Applica correzioni
        </button>
      </div>
    </div>
  </div>
)}

{showAutoModal && (
  <div
    style={{
      position: "fixed",
      inset: 0,
      background: "rgba(0,0,0,0.72)",
      backdropFilter: "blur(6px)",
      display: "grid",
      placeItems: "center",
      zIndex: 9999,
      padding: 20,
    }}
  >
    <div
      style={{
        width: "100%",
        maxWidth: 1100,
        borderRadius: 22,
        border: "1px solid rgba(255,255,255,0.12)",
        background: "linear-gradient(180deg, rgba(18,22,31,0.98), rgba(8,10,15,0.98))",
        boxShadow: "0 20px 80px rgba(0,0,0,0.55)",
        padding: 20,
        display: "grid",
        gap: 16,
      }}
    >
      <div>
        <div style={{ fontSize: 22, fontWeight: 900 }}>Correzione Auto Manuale</div>
        <div style={{ marginTop: 6, fontSize: 13, opacity: 0.76 }}>
          Modifica manualmente l’auto. Le correzioni verranno applicate a tabella, DG, CSV e PNG.
        </div>
      </div>

      <div
        style={{
          borderRadius: 16,
          border: "1px solid rgba(255,255,255,0.10)",
          background: "rgba(0,0,0,0.22)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            maxHeight: "60vh",
            overflowY: "auto",
            overflowX: "hidden",
          }}
        >
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              tableLayout: "fixed",
            }}
          >
            <thead
              style={{
                position: "sticky",
                top: 0,
                zIndex: 2,
                background: "rgba(10,12,18,0.96)",
                backdropFilter: "blur(10px)",
              }}
            >
              <tr>
                <th style={{ padding: "12px", textAlign: "left", fontSize: 12, opacity: 0.8, width: 100 }}>
                  Pos
                </th>
                <th style={{ padding: "12px", textAlign: "left", fontSize: 12, opacity: 0.8, width: 260 }}>
                  Pilota
                </th>
                <th style={{ padding: "12px", textAlign: "left", fontSize: 12, opacity: 0.8, width: 320 }}>
                  Auto OCR
                </th>
                <th style={{ padding: "12px", textAlign: "left", fontSize: 12, opacity: 0.8 }}>
                  Auto corretta
                </th>
              </tr>
            </thead>

            <tbody>
              {displayRows.map((row) => {
                const currentValue = String(manualAutoDraft[row.sourcePosGara] ?? "").trim()
const originalValue = String(row.auto ?? "").trim()
const changed = currentValue !== originalValue

const rowStatus = String(
  manualDistaccoOverrides[row.sourcePosGara] ??
  row.distaccoDalPrimo ??
  row.tempoTotaleGara ??
  ""
)
  .trim()
  .toUpperCase()

const isAbsence =
  rowStatus === "ASS-I" ||
  rowStatus === "ASS-G"
const unresolved =
  !isAbsence &&
  !UNION_GR2_CARS.some(
    (car) => car === currentValue
  )

                return (
                  <tr
                    key={`manual-auto-${row.sourcePosGara}`}
                    style={{
                      background: changed
                        ? "linear-gradient(90deg, rgba(160,90,255,0.10), rgba(255,255,255,0.02))"
                        : "transparent",
                    }}
                  >
                    <td
                      style={{
                        padding: "12px",
                        borderBottom: "1px solid rgba(255,255,255,0.08)",
                      }}
                    >
                      <PosBadge pos={row.posGara} />
                    </td>

                    <td
                      style={{
                        padding: "12px",
                        borderBottom: "1px solid rgba(255,255,255,0.08)",
                        fontWeight: 700,
                      }}
                    >
                      {row.pilota || "-"}
                    </td>

                    <td
                      style={{
                        padding: "12px",
                        borderBottom: "1px solid rgba(255,255,255,0.08)",
                        color: "rgba(255,255,255,0.86)",
                        fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                        fontSize: 13,
                      }}
                    >
                      {row.auto || "-"}
                    </td>

                    <td
                      style={{
                        padding: "12px",
                        borderBottom: "1px solid rgba(255,255,255,0.08)",
                      }}
                    >
                      <select
  value={manualAutoDraft[row.sourcePosGara] ?? ""}
  onChange={(e) =>
    setManualAutoDraft((prev) => ({
      ...prev,
      [row.sourcePosGara]: e.target.value,
    }))
  }
  style={{
    width: "100%",
    padding: "10px 12px",
    borderRadius: 10,
    border: unresolved
  ? "1px solid rgba(255,90,90,0.75)"
  : changed
    ? "1px solid rgba(160,90,255,0.30)"
    : "1px solid rgba(255,255,255,0.14)",
    background: "rgba(0,0,0,0.24)",
    color: "white",
    boxSizing: "border-box",
  }}
>
  <option value="">Seleziona auto...</option>

  {UNION_GR2_CARS.map((car) => (
    <option
      key={car}
      value={car}
      style={{ background: "#11151d", color: "white" }}
    >
      {car}
    </option>
  ))}
</select>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, flexWrap: "wrap" }}>
        <button
          onClick={() => setShowAutoModal(false)}
          style={{
            padding: "12px 16px",
            borderRadius: 14,
            border: "1px solid rgba(255,255,255,0.14)",
            background: "rgba(255,255,255,0.06)",
            color: "white",
            cursor: "pointer",
            fontWeight: 900,
            textTransform: "uppercase",
            letterSpacing: 0.5,
          }}
        >
          Chiudi
        </button>

        <button
          onClick={resetAutoCorrections}
          style={{
            padding: "12px 16px",
            borderRadius: 14,
            border: "1px solid rgba(255,255,255,0.14)",
            background: "rgba(255,255,255,0.06)",
            color: "white",
            cursor: "pointer",
            fontWeight: 900,
            textTransform: "uppercase",
            letterSpacing: 0.5,
          }}
        >
          Reset
        </button>

        <button
          onClick={applyAutoCorrections}
          style={{
            padding: "12px 16px",
            borderRadius: 14,
            border: "1px solid rgba(160,90,255,0.30)",
            background: "rgba(160,90,255,0.20)",
            color: "white",
            cursor: "pointer",
            fontWeight: 900,
            textTransform: "uppercase",
            letterSpacing: 0.5,
            boxShadow: "0 0 22px rgba(160,90,255,0.12)",
          }}
        >
          Applica correzioni
        </button>
      </div>
    </div>
  </div>
)}


{showManualImportModal && (
  <div
    style={{
      position: "fixed",
      inset: 0,
      zIndex: 10000,
      background: "rgba(0,0,0,0.78)",
      backdropFilter: "blur(6px)",
      display: "grid",
      placeItems: "center",
      padding: 20,
    }}
  >
    <div
      style={{
        width: "100%",
        maxWidth: 850,
        maxHeight: "90vh",
        overflowY: "auto",
        borderRadius: 20,
        border: "1px solid rgba(64,224,208,0.35)",
        background: "#10151f",
        padding: 24,
        display: "grid",
        gap: 16,
        boxShadow: "0 20px 70px rgba(0,0,0,0.6)",
      }}
    >
      <div style={{ fontSize: 21, fontWeight: 900 }}>
        IMPORTAZIONE MANUALE LOBBY
      </div>

      <div style={{ fontSize: 13, opacity: 0.75 }}>
        Gara {currentRace} · {selectedLeague} · {selectedLobby}
        <div style={{ marginTop: 6 }}>
          Incolla il JSON standard UNION v1.
          I dati non verranno applicati senza conferma.
        </div>
      </div>

      <textarea
        value={manualImportJson}
        
        onDragOver={(e) => {
          e.preventDefault()
          e.dataTransfer.dropEffect = "copy"
        }}
        onDrop={async (e) => {
          e.preventDefault()

          const file = e.dataTransfer.files?.[0]
          if (!file) return

          if (!file.name.toLowerCase().endsWith(".json")) {
            setManualImportError("Trascina un file .json valido.")
            return
          }

          try {
            const content = await file.text()
            setManualImportJson(content)
            setManualImportError("")
            setManualImportValidated(false)
          } catch {
            setManualImportError("Impossibile leggere il file JSON.")
          }
        }}

        onChange={(e) => {
  setManualImportJson(e.target.value)
  setManualImportError("")
  setManualImportValidated(false)
}}
        placeholder="Incolla qui il JSON della lobby..."
        rows={16}
        spellCheck={false}
        style={{
          width: "100%",
          boxSizing: "border-box",
          resize: "vertical",
          borderRadius: 12,
          padding: 14,
          background: "rgba(0,0,0,0.35)",
          border: "1px solid rgba(255,255,255,0.15)",
          color: "white",
          fontFamily: "monospace",
          fontSize: 12,
          lineHeight: 1.6,
        }}
      />

      {manualImportError && (
        <div style={{ color: "#ff8080", fontSize: 12 }}>
          {manualImportError}
        </div>
      )}

      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <button
          onClick={() => setShowManualImportModal(false)}
          style={{
            padding: "10px 18px",
            borderRadius: 10,
            background: "rgba(255,255,255,0.08)",
            border: "1px solid rgba(255,255,255,0.15)",
            color: "white",
            cursor: "pointer",
            fontWeight: 800,
          }}
        >
          ANNULLA
        </button>

        
<button
  onClick={() => {
    setManualImportValidated(false)

    try {
      const data: unknown = JSON.parse(manualImportJson)

      if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new Error("Il JSON deve contenere un oggetto.")
      }

      const obj = data as Record<string, unknown>

      if (obj.schemaVersion !== 1) {
        throw new Error("Versione JSON non supportata. Richiesta: 1.")
      }

            const meta = obj.unionMeta as Record<string, unknown> | null

      if (!meta || typeof meta !== "object" || Array.isArray(meta)) {
        throw new Error("Mancano i dati di gara, lega e lobby.")
      }

      if (unionFinalsMode) {
        if (String(meta.gara).trim().toUpperCase() !== "FINALE") {
          throw new Error("Il JSON deve essere relativo alla FINALE.")
        }
      } else if (Number(meta.gara) !== currentRace) {
        throw new Error("Il numero di gara non corrisponde alla selezione.")
      }

      const normalizeLobby = (value: unknown) =>
        String(value ?? "").trim().toUpperCase().replace(/^A0+/, "A")

            if (!unionFinalsMode && normalizeLobby(meta.lobby) !== normalizeLobby(selectedLobby)) {
        throw new Error("La lobby non corrisponde alla selezione.")
      }

      if (!Array.isArray(obj.rows) || obj.rows.length === 0 || obj.rows.length > 14) {
        throw new Error("La gara deve contenere da 1 a 14 piloti.")
      }

      if (!Array.isArray(obj.qualiRows)) {
        throw new Error("Manca l'elenco delle qualifiche.")
      }

      const raceFields = [
        "pilota", "auto", "tempoTotaleGara",
        "distaccoDalPrimo", "migliorGiroGara", "tempoQualifica"
      ]

      const qualiFields = ["pilota", "auto", "tempo", "distacco"]

      const validateRows = (
        values: unknown[],
        fields: string[],
        positionField: string
      ) => {
        const positions = new Set<number>()
        const pilots = new Set<string>()

        values.forEach((value, index) => {
          if (!value || typeof value !== "object" || Array.isArray(value)) {
            throw new Error(`Riga ${index + 1} non valida.`)
          }

          const row = value as Record<string, unknown>
          const position = row[positionField]

          if (
            typeof position !== "number" ||
            !Number.isInteger(position) ||
            position < 1 ||
            position > 14 ||
            positions.has(position)
          ) {
            throw new Error(`Posizione non valida o duplicata alla riga ${index + 1}.`)
          }

          positions.add(position)

          for (const field of fields) {
            if (typeof row[field] !== "string") {
              throw new Error(`Campo "${field}" non valido alla riga ${index + 1}.`)
            }
          }

          const pilot = String(row.pilota).trim().toLowerCase()

          if (!pilot || pilots.has(pilot)) {
            throw new Error(`Pilota mancante o duplicato alla riga ${index + 1}.`)
          }

          pilots.add(pilot)
        })
      }

      validateRows(obj.rows, raceFields, "posGara")
      validateRows(obj.qualiRows, qualiFields, "pos")

      for (const row of obj.rows as Record<string, unknown>[]) {
        if (row.pole !== undefined && typeof row.pole !== "string") {
          throw new Error("Il campo pole deve essere una stringa.")
        }
      }

      setManualImportError("")
      setManualImportValidated(true)
    } catch (err) {
      setManualImportError(
        err instanceof Error ? err.message : "JSON non valido."
      )
    }
  }}

          style={{
            padding: "10px 18px",
            borderRadius: 10,
            background: "rgba(64,224,208,0.15)",
            border: "1px solid rgba(64,224,208,0.35)",
            color: "white",
            opacity: 1,
cursor: "pointer",
            fontWeight: 900,
          }}
        >
          VERIFICA JSON
        </button>
        
<button
  type="button"
  disabled={!manualImportValidated}
  onClick={prepareManualLobbyImport}
  style={{
    padding: "10px 18px",
    borderRadius: 10,
    background: manualImportValidated
      ? "rgba(34,197,94,0.22)"
      : "rgba(255,255,255,0.06)",
    border: manualImportValidated
      ? "1px solid rgba(34,197,94,0.65)"
      : "1px solid rgba(255,255,255,0.12)",
    color: "white",
    opacity: manualImportValidated ? 1 : 0.45,
    cursor: manualImportValidated ? "pointer" : "not-allowed",
    fontWeight: 900,
  }}
>
  IMPORTA LOBBY
</button>

      </div>
    </div>
  </div>
)}


{showQualiModal && (
  <div
    style={{
      position: "fixed",
      inset: 0,
      background: "rgba(0,0,0,0.72)",
      backdropFilter: "blur(6px)",
      display: "grid",
      placeItems: "center",
      zIndex: 9999,
      padding: 20,
    }}
  >
    <div
      style={{
        width: "100%",
        maxWidth: 1100,
        borderRadius: 22,
        border: "1px solid rgba(255,255,255,0.12)",
        background: "linear-gradient(180deg, rgba(18,22,31,0.98), rgba(8,10,15,0.98))",
        boxShadow: "0 20px 80px rgba(0,0,0,0.55)",
        padding: 20,
        display: "grid",
        gap: 16,
      }}
    >
      <div>
        <div style={{ fontSize: 22, fontWeight: 900 }}>Correzione Qualifiche Manuale</div>
        <div style={{ marginTop: 6, fontSize: 13, opacity: 0.76 }}>
          Inserisci o correggi manualmente il tempo qualifica. Le modifiche verranno applicate a tabella, PP, best quali, CSV e PNG.
        </div>
      </div>

      <div
        style={{
          borderRadius: 16,
          border: "1px solid rgba(255,255,255,0.10)",
          background: "rgba(0,0,0,0.22)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            maxHeight: "60vh",
            overflowY: "auto",
            overflowX: "hidden",
          }}
        >
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              tableLayout: "fixed",
            }}
          >
            <thead
              style={{
                position: "sticky",
                top: 0,
                zIndex: 2,
                background: "rgba(10,12,18,0.96)",
                backdropFilter: "blur(10px)",
              }}
            >
              <tr>
                <th style={{ padding: "12px", textAlign: "left", fontSize: 12, opacity: 0.8, width: 100 }}>
                  Pos
                </th>
                <th style={{ padding: "12px", textAlign: "left", fontSize: 12, opacity: 0.8, width: 260 }}>
                  Pilota
                </th>
                <th style={{ padding: "12px", textAlign: "left", fontSize: 12, opacity: 0.8, width: 220 }}>
                  Qualifica OCR
                </th>
                <th style={{ padding: "12px", textAlign: "left", fontSize: 12, opacity: 0.8 }}>
                  Qualifica corretta
                </th>
              </tr>
            </thead>

            <tbody>
              {displayRows.map((row) => {
                const previewRow = previewRows.find(
  (r) => r.sourcePosGara === row.sourcePosGara
)

const originalValue = String(previewRow?.tempoQualifica ?? "").trim()
const currentValue = String(
  manualQualiDraft[row.sourcePosGara] ??
    manualQualiOverrides[row.sourcePosGara] ??
    row.tempoQualifica ??
    ""
).trim()

const changed = currentValue !== originalValue

                return (
                  <tr
                    key={`manual-quali-${row.sourcePosGara}`}
                    style={{
                      background: changed
                        ? "linear-gradient(90deg, rgba(160,90,255,0.10), rgba(255,255,255,0.02))"
                        : "transparent",
                    }}
                  >
                    <td style={{ padding: "12px", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                      <PosBadge pos={row.posGara} />
                    </td>

                    <td
                      style={{
                        padding: "12px",
                        borderBottom: "1px solid rgba(255,255,255,0.08)",
                        color: "rgba(255,255,255,0.86)",
                        fontWeight: 700,
                      }}
                    >
                      {row.pilota || "-"}
                    </td>

                    <td
  style={{
    padding: "12px",
    borderBottom: "1px solid rgba(255,255,255,0.08)",
    color: "rgba(255,255,255,0.86)",
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
    fontSize: 13,
  }}
>
  {renderPrtQualifyingCell({
    row,
    exporting: false,
  })}
</td>

                    <td
                      style={{
                        padding: "12px",
                        borderBottom: "1px solid rgba(255,255,255,0.08)",
                      }}
                    >
                      <div style={{ display: "grid", gap: 6 }}>
  <input
    value={manualQualiDraft[row.sourcePosGara] ?? ""}
    onChange={(e) =>
      setManualQualiDraft((prev) => ({
        ...prev,
        [row.sourcePosGara]: e.target.value,
      }))
    }
    placeholder="Es. 1:47.532"
    style={{
      width: "100%",
      padding: "10px 12px",
      borderRadius: 10,
      border: changed
        ? "1px solid rgba(160,90,255,0.30)"
        : "1px solid rgba(255,255,255,0.14)",
      background: changed
        ? "linear-gradient(90deg, rgba(160,90,255,0.12), rgba(0,0,0,0.24))"
        : "rgba(0,0,0,0.24)",
      color: "white",
      boxSizing: "border-box",
    }}
  />

  {changed && (
    <div style={{ fontSize: 11, opacity: 0.7 }}>
      Modificato
    </div>
  )}
</div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, flexWrap: "wrap" }}>
        <button
          onClick={() => setShowQualiModal(false)}
          style={{
            padding: "12px 16px",
            borderRadius: 14,
            border: "1px solid rgba(255,255,255,0.14)",
            background: "rgba(255,255,255,0.06)",
            color: "white",
            cursor: "pointer",
            fontWeight: 900,
            textTransform: "uppercase",
            letterSpacing: 0.5,
          }}
        >
          Chiudi
        </button>

        <button
          onClick={resetQualiCorrections}
          style={{
            padding: "12px 16px",
            borderRadius: 14,
            border: "1px solid rgba(255,255,255,0.14)",
            background: "rgba(255,255,255,0.06)",
            color: "white",
            cursor: "pointer",
            fontWeight: 900,
            textTransform: "uppercase",
            letterSpacing: 0.5,
          }}
        >
          Reset
        </button>

        <button
          onClick={applyQualiCorrections}
          style={{
            padding: "12px 16px",
            borderRadius: 14,
            border: "1px solid rgba(160,90,255,0.30)",
            background: "rgba(160,90,255,0.20)",
            color: "white",
            cursor: "pointer",
            fontWeight: 900,
            textTransform: "uppercase",
            letterSpacing: 0.5,
            boxShadow: "0 0 22px rgba(160,90,255,0.12)",
          }}
        >
          Applica correzioni
        </button>
      </div>
    </div>
  </div>
)}

{showDistaccoModal && (
  <div
    style={{
      position: "fixed",
      inset: 0,
      background: "rgba(0,0,0,0.72)",
      backdropFilter: "blur(6px)",
      display: "grid",
      placeItems: "center",
      zIndex: 9999,
      padding: 20,
    }}
  >
    <div
      style={{
        width: "100%",
        maxWidth: 1100,
        borderRadius: 22,
        border: "1px solid rgba(255,255,255,0.12)",
        background: "linear-gradient(180deg, rgba(18,22,31,0.98), rgba(8,10,15,0.98))",
        boxShadow: "0 20px 80px rgba(0,0,0,0.55)",
        padding: 20,
        display: "grid",
        gap: 16,
      }}
    >
      <div>
        <div style={{ fontSize: 22, fontWeight: 900 }}>Correzione Distacco Manuale</div>
        <div style={{ marginTop: 6, fontSize: 13, opacity: 0.76 }}>
          Inserisci un distacco manuale oppure uno stato come DOPPIATO, NC, BOX o DSQ.
        </div>
      </div>

      <div
        style={{
          borderRadius: 16,
          border: "1px solid rgba(255,255,255,0.10)",
          background: "rgba(0,0,0,0.22)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            maxHeight: "60vh",
            overflowY: "auto",
            overflowX: "hidden",
          }}
        >
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              tableLayout: "fixed",
            }}
          >
            <thead
              style={{
                position: "sticky",
                top: 0,
                zIndex: 2,
                background: "rgba(10,12,18,0.96)",
                backdropFilter: "blur(10px)",
              }}
            >
              <tr>
                <th style={{ padding: "12px", textAlign: "left", fontSize: 12, opacity: 0.8, width: 100 }}>
                  Pos
                </th>
                <th style={{ padding: "12px", textAlign: "left", fontSize: 12, opacity: 0.8, width: 260 }}>
                  Pilota
                </th>
                <th style={{ padding: "12px", textAlign: "left", fontSize: 12, opacity: 0.8, width: 220 }}>
                  Distacco OCR
                </th>
                <th style={{ padding: "12px", textAlign: "left", fontSize: 12, opacity: 0.8 }}>
                  Distacco corretto
                </th>
              </tr>
            </thead>

            <tbody>
              {displayRows.map((row) => {
                const currentValue = String(manualDistaccoDraft[row.sourcePosGara] ?? "").trim()
                const originalValue = String(row.distaccoDalPrimo ?? "").trim()
                const changed = currentValue !== originalValue

                return (
                  <tr
                    key={`manual-distacco-${row.sourcePosGara}`}
                    style={{
                      background: changed
                        ? "linear-gradient(90deg, rgba(160,90,255,0.10), rgba(255,255,255,0.02))"
                        : "transparent",
                    }}
                  >
                    <td style={{ padding: "12px", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                      <PosBadge pos={row.posGara} />
                    </td>

                    <td
                      style={{
                        padding: "12px",
                        borderBottom: "1px solid rgba(255,255,255,0.08)",
                        color: "rgba(255,255,255,0.86)",
                        fontWeight: 700,
                      }}
                    >
                      {row.pilota || "-"}
                    </td>

                    <td
                      style={{
                        padding: "12px",
                        borderBottom: "1px solid rgba(255,255,255,0.08)",
                        color: "rgba(255,255,255,0.86)",
                        fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                        fontSize: 13,
                      }}
                    >
                      {row.distaccoDalPrimo || "-"}
                    </td>

                    <td
                      style={{
                        padding: "12px",
                        borderBottom: "1px solid rgba(255,255,255,0.08)",
                        display: "grid",
                        gap: 8,
                      }}
                    >
                      <input
                        value={manualDistaccoDraft[row.sourcePosGara] ?? ""}
                        onChange={(e) =>
                          setManualDistaccoDraft((prev) => ({
                            ...prev,
                            [row.sourcePosGara]: e.target.value,
                          }))
                        }
                        placeholder="Es. +12.345 / +1:14.960 / DOPPIATO / NC / BOX / DSQ"
                        style={{
                          width: "100%",
                          padding: "10px 12px",
                          borderRadius: 10,
                          border: changed
                            ? "1px solid rgba(160,90,255,0.30)"
                            : "1px solid rgba(255,255,255,0.14)",
                          background: "rgba(0,0,0,0.24)",
                          color: "white",
                          boxSizing: "border-box",
                        }}
                      />

                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        {["DOPPIATO", "NC", "BOX", "DSQ"].map((label) => (
                          <button
                            key={label}
                            onClick={() =>
                              setManualDistaccoDraft((prev) => ({
                                ...prev,
                                [row.sourcePosGara]: label,
                              }))
                            }
                            style={{
                              padding: "6px 10px",
                              borderRadius: 8,
                              border: "1px solid rgba(255,255,255,0.16)",
                              background: "rgba(255,255,255,0.08)",
                              color: "white",
                              cursor: "pointer",
                              fontSize: 11,
                              fontWeight: 800,
                              textTransform: "uppercase",
                            }}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, flexWrap: "wrap" }}>
        <button
          onClick={() => setShowDistaccoModal(false)}
          style={{
            padding: "12px 16px",
            borderRadius: 14,
            border: "1px solid rgba(255,255,255,0.14)",
            background: "rgba(255,255,255,0.06)",
            color: "white",
            cursor: "pointer",
            fontWeight: 900,
            textTransform: "uppercase",
            letterSpacing: 0.5,
          }}
        >
          Chiudi
        </button>

        <button
          onClick={resetDistaccoCorrections}
          style={{
            padding: "12px 16px",
            borderRadius: 14,
            border: "1px solid rgba(255,255,255,0.14)",
            background: "rgba(255,255,255,0.06)",
            color: "white",
            cursor: "pointer",
            fontWeight: 900,
            textTransform: "uppercase",
            letterSpacing: 0.5,
          }}
        >
          Reset
        </button>

        <button
          onClick={applyDistaccoCorrections}
          style={{
            padding: "12px 16px",
            borderRadius: 14,
            border: "1px solid rgba(160,90,255,0.30)",
            background: "rgba(160,90,255,0.20)",
            color: "white",
            cursor: "pointer",
            fontWeight: 900,
            textTransform: "uppercase",
            letterSpacing: 0.5,
            boxShadow: "0 0 22px rgba(160,90,255,0.12)",
          }}
        >
          Applica correzioni
        </button>
      </div>
    </div>
  </div>
)}

<div
  style={{
    position: "fixed",
    left: "-24000px",
    top: 0,
    width: 1920,
    height: 1080,
    pointerEvents: "none",
    zIndex: -1,
    opacity: 1,
  }}
>
  <div ref={provisionalExportRef}>
  {provisionalRenderData && (
    <div
      style={{
        width: 1920,
        height: 1080,
        boxSizing: "border-box",
        display: "grid",
        gap: 12,
        padding: "10px 18px 12px 18px",
        alignContent: "start",
        borderRadius: 22,
        background:
          "radial-gradient(1200px 600px at 15% 10%, rgba(255,215,0,0.14), transparent 50%)," +
          "radial-gradient(900px 500px at 85% 20%, rgba(160,90,255,0.16), transparent 50%)," +
          "linear-gradient(180deg, #0b0d12 0%, #07080c 100%)",
        border: "1px solid rgba(255,255,255,0.10)",
        boxShadow: "0 14px 60px rgba(0,0,0,0.45)",
        overflow: "hidden",
      }}
    >
      <AppHeader
  mainTitle={`${provisionalRenderData.lobby} ${provisionalRenderData.league}`}
  sideLabel={`CLASSIFICHE PROVVISORIE GARA ${provisionalRenderData.raceNumber} <gold>/</gold> ${UNION_PROVISIONAL_CIRCUITS[provisionalRenderData.raceNumber] || ""}`}
  subtitle="UNION Timing Assistant"
  pngExport={true}
/>
      <SummaryStrip
  winner={provisionalRenderData.snapshot.winner}
  bestQuali={provisionalRenderData.snapshot.bestQuali}
  bestRaceLap={provisionalRenderData.snapshot.bestRaceLap}
  unionMeta={{
    ...provisionalRenderData.snapshot.unionMeta,
    gara: `Gara ${provisionalRenderData.raceNumber}`,
    lega: provisionalRenderData.league,
  }}
  showMeta={true}
  showLobby={true}
  exporting={true}
/>

<ResultsTable
  previewRows={provisionalRenderData.snapshot.finalRows}
  bestRaceLap={provisionalRenderData.snapshot.bestRaceLap}
  unionMeta={{
    ...provisionalRenderData.snapshot.unionMeta,
    gara: `Gara ${provisionalRenderData.raceNumber}`,
    lega: provisionalRenderData.league,
  }}
  prtMode={false}
  unionMode={true}
  exporting={true}
  penalties={provisionalRenderData.snapshot.penalties}
  dgMeasureTypes={provisionalRenderData.snapshot.dgMeasureTypes ?? {}}
    dgSpecialMeasures={provisionalRenderData.snapshot.dgSpecialMeasures ?? {}}
  forceHideMeta={true}
  unjustifiedAbsenceCounts={getDefinitiveAbsenceCounts(
    provisionalRenderData.raceNumber
  )}
  tableTitle="Classifica provvisoria"
/>
    </div>
  )}
</div>
</div>

<div
  style={{
    position: "fixed",
    left: "-20000px",
    top: 0,
    width: 1920,
    height: 1080,
    pointerEvents: "none",
    zIndex: -1,
    opacity: 1,
  }}
>
  <div ref={exportRef}>
    {finalRows.length > 0 && (
      <div
        style={{
          width: 1920,
          height: 1080,
          boxSizing: "border-box",
          display: "grid",
          gap: 12,
          padding: "10px 18px 12px 18px",
          alignContent: "start",
          borderRadius: 22,
          background:
            "radial-gradient(1200px 600px at 15% 10%, rgba(255,215,0,0.14), transparent 50%)," +
            "radial-gradient(900px 500px at 85% 20%, rgba(160,90,255,0.16), transparent 50%)," +
            "linear-gradient(180deg, #0b0d12 0%, #07080c 100%)",
          border: "1px solid rgba(255,255,255,0.10)",
          boxShadow: "0 14px 60px rgba(0,0,0,0.45)",
          overflow: "hidden",
        }}
      >
        <AppHeader
  mainTitle={exportTexts.mainTitle}
  sideLabel={
    unionFinalsMode
      ? exportTexts.sideLabel
      : `LOBBY ${selectedLobby} <gold>/</gold> ${UNION_PROVISIONAL_CIRCUITS[currentRace] || ""}`
  }
  subtitle={exportTexts.subtitle}
  pngExport={true}
/>

        <SummaryStrip
          winner={winner}
          bestQuali={bestQuali}
          bestRaceLap={bestRaceLap}
          unionMeta={{ ...unionMeta, gara: normalizedGaraForOutput, lega: effectiveLega }}
          showMeta={showMeta}
          showLobby={showLobby}
          exporting={true}
        />

        <ResultsTable
          previewRows={finalRowsWithDnp}
          bestRaceLap={bestRaceLap}
          unionMeta={{ ...unionMeta, gara: normalizedGaraForOutput, lega: effectiveLega }}
          prtMode={prtMode}
          unionMode={unionMode}
                    exporting={true}
          hidePoints={unionFinalsMode}
          penalties={penalties}
          dgMeasureTypes={dgMeasureTypes}
          dgSpecialMeasures={dgSpecialMeasures}
          forceHideMeta={!exportMetaInPng}
          unjustifiedAbsenceCounts={unjustifiedAbsenceCounts}
          tableTitle="Classifica definitiva"
        />
      </div>
    )}
  </div>
</div>
  
{/* CONTENITORE ESPORTAZIONE PNG DEFINITIVI */}
<div
  style={{
    position: "fixed",
    left: "-28000px",
    top: 0,
    width: 1920,
    height: 1080,
    pointerEvents: "none",
    zIndex: -1,
    opacity: 1,
  }}
>
  <div ref={definitiveExportRef}>
    {definitiveRenderData && (
      <div
        style={{
          width: 1920,
          height: 1080,
          boxSizing: "border-box",
          display: "grid",
          gap: 12,
          padding: "10px 18px 12px 18px",
          alignContent: "start",
          borderRadius: 22,
          background:
            "radial-gradient(1200px 600px at 15% 10%, rgba(255,215,0,0.14), transparent 50%)," +
            "radial-gradient(900px 500px at 85% 20%, rgba(160,90,255,0.16), transparent 50%)," +
            "linear-gradient(180deg, #0b0d12 0%, #07080c 100%)",
          border: "1px solid rgba(255,255,255,0.10)",
          boxShadow: "0 14px 60px rgba(0,0,0,0.45)",
          overflow: "hidden",
        }}
      >
        <AppHeader
  mainTitle={`UNION 2026 - ROUND 2 | LEGA ${definitiveRenderData.league}`}
  sideLabel={`LOBBY ${definitiveRenderData.lobby} <gold>/</gold> ${UNION_PROVISIONAL_CIRCUITS[definitiveRenderData.raceNumber] || ""}`}
  subtitle="UNION Timing Assistant"
  pngExport={true}
/>

        <SummaryStrip
          winner={definitiveRenderData.snapshot.winner}
          bestQuali={definitiveRenderData.snapshot.bestQuali}
          bestRaceLap={definitiveRenderData.snapshot.bestRaceLap}
          unionMeta={{
            ...definitiveRenderData.snapshot.unionMeta,
            gara: `Gara ${definitiveRenderData.raceNumber}`,
            lega: definitiveRenderData.league,
          }}
          showMeta={showMeta}
          showLobby={showLobby}
          exporting={true}
        />

        <ResultsTable
          previewRows={getDefinitiveRowsForSnapshot(
            definitiveRenderData.snapshot
          )}
          bestRaceLap={definitiveRenderData.snapshot.bestRaceLap}
          unionMeta={{
            ...definitiveRenderData.snapshot.unionMeta,
            gara: `Gara ${definitiveRenderData.raceNumber}`,
            lega: definitiveRenderData.league,
          }}
          prtMode={false}
          unionMode={true}
          exporting={true}
          penalties={definitiveRenderData.snapshot.penalties}
          dgMeasureTypes={
            definitiveRenderData.snapshot.dgMeasureTypes ?? {}
          }
          dgSpecialMeasures={
            definitiveRenderData.snapshot.dgSpecialMeasures ?? {}
          }
          forceHideMeta={!exportMetaInPng}
          unjustifiedAbsenceCounts={getDefinitiveAbsenceCounts(
            definitiveRenderData.raceNumber
          )}
          tableTitle="Classifica definitiva"
        />
      </div>
    )}
  </div>
</div>

{/* CONTENITORE ESPORTAZIONE HTML CLASSIFICHE */}
<div
  style={{
    position: "fixed",
    left: "-24000px",
    top: 0,
    width: 1920,
    pointerEvents: "none",
    zIndex: -1,
    opacity: 1,
  }}
>
  <div ref={championshipHtmlExportRef}>
    <div
      className="championship-html-export-root"
      style={{
        width: "100%",
        maxWidth: 1600,
        margin: "0 auto",
        display: "grid",
        gap: 14,
        padding: 18,
        boxSizing: "border-box",
        borderRadius: 22,
        background:
          "radial-gradient(1200px 600px at 15% 10%, rgba(255,215,0,0.14), transparent 50%)," +
          "radial-gradient(900px 500px at 85% 20%, rgba(160,90,255,0.16), transparent 50%)," +
          "linear-gradient(180deg, #0b0d12 0%, #07080c 100%)",
        border: "1px solid rgba(255,255,255,0.10)",
        boxShadow: "0 14px 60px rgba(0,0,0,0.45)",
      }}
    >

      <AppHeader
  mainTitle={exportTexts.mainTitle}
  sideLabel={exportTexts.sideLabel}
  subtitle={exportTexts.subtitle}
/>

<ChampionshipTableBlock
  selectedLeague={selectedLeague}
  currentRace={currentRace}
  championshipRacesIncludedLabel={championshipRacesIncludedLabel}
  driverChampionshipByLeague={driverChampionshipByLeague}
  exporting={true}
/>

<ChampionshipHtmlLegend />
  </div>
</div>
</div>
    </div>
  </div>
  )
}