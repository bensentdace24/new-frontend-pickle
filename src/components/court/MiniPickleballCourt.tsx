"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import type { CourtStatus, Player, RallyMode } from "@/types/pickleball";

export interface MiniCourtPlayer {
  id: number;
  player_id: number;
  side: 0 | 1;
  player: Pick<Player, "name" | "skill_level" | "wins" | "losses">;
}

interface MiniPickleballCourtProps {
  courtId: number;
  status: CourtStatus;
  rallyMode?: RallyMode;
  players?: MiniCourtPlayer[];
  interactive?: boolean;
  onCourtClick?: () => void;
  className?: string;
}

interface DotEntity {
  id: string;
  name: string;
  skill: string;
  record: string;
  side: 0 | 1;
  slotIndex: number;
  totalOnSide: number;
  x: number;
  y: number;
}

export function MiniPickleballCourt({
  courtId,
  status,
  rallyMode = "balanced",
  players = [],
  interactive = true,
  onCourtClick,
  className = "",
}: MiniPickleballCourtProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const ballRef = useRef<SVGCircleElement | null>(null);
  const ballGlowRef = useRef<SVGCircleElement | null>(null);
  const ballShadowRef = useRef<SVGEllipseElement | null>(null);
  const trailPathRef = useRef<SVGPolylineElement | null>(null);
  const pulseRingRef = useRef<SVGCircleElement | null>(null);
  const dotGroupRefs = useRef<(SVGGElement | null)[]>([]);

  const [hoveredDot, setHoveredDot] = useState<DotEntity | null>(null);
  const customTargetRef = useRef<{ x: number; y: number; side: 0 | 1 } | null>(
    null,
  );

  // Build player dot roster: real game players when playing, or 2 gentle warm-up dots when open
  const dotRoster = useMemo<DotEntity[]>(() => {
    if (status === "maintenance") return [];

    if (status === "playing" && players.length >= 2) {
      const sideA = players.filter((p) => p.side === 0);
      const sideB = players.filter((p) => p.side === 1);
      const result: DotEntity[] = [];

      sideA.forEach((gp, idx) => {
        const yHome =
          sideA.length === 1 ? 78 : idx === 0 ? 48 : 108;
        result.push({
          id: `p-${gp.player_id}-${idx}`,
          name: gp.player.name,
          skill: gp.player.skill_level?.toUpperCase() ?? "UNRATED",
          record: `${gp.player.wins}W-${gp.player.losses}L`,
          side: 0,
          slotIndex: idx,
          totalOnSide: sideA.length,
          x: 62,
          y: yHome,
        });
      });

      sideB.forEach((gp, idx) => {
        const yHome =
          sideB.length === 1 ? 78 : idx === 0 ? 48 : 108;
        result.push({
          id: `p-${gp.player_id}-b-${idx}`,
          name: gp.player.name,
          skill: gp.player.skill_level?.toUpperCase() ?? "UNRATED",
          record: `${gp.player.wins}W-${gp.player.losses}L`,
          side: 1,
          slotIndex: idx,
          totalOnSide: sideB.length,
          x: 218,
          y: yHome,
        });
      });

      return result;
    }

    // Open available court: 2 calm warm-up practice dots rallying smoothly
    return [
      {
        id: `warmup-a-${courtId}`,
        name: "Open Slot · Team A",
        skill: "READY",
        record: "Tap to assign",
        side: 0,
        slotIndex: 0,
        totalOnSide: 1,
        x: 68,
        y: 78,
      },
      {
        id: `warmup-b-${courtId}`,
        name: "Open Slot · Team B",
        skill: "READY",
        record: "Tap to assign",
        side: 1,
        slotIndex: 0,
        totalOnSide: 1,
        x: 212,
        y: 78,
      },
    ];
  }, [courtId, players, status]);

  useEffect(() => {
    if (status === "maintenance" || dotRoster.length < 2) return;

    const isPlaying = status === "playing";
    const seedPhase = (courtId * 137) % 100;

    // Mutable simulation state inside rAF loop
    const simDots = dotRoster.map((d) => ({
      ...d,
      curX: d.x,
      curY: d.y,
    }));

    const getHomePos = (d: (typeof simDots)[number]) => {
      if (!isPlaying) {
        return {
          x: d.side === 0 ? 74 : 206,
          y: 78,
        };
      }
      const xBase =
        rallyMode === "dink"
          ? d.side === 0
            ? 95
            : 185
          : rallyMode === "drive"
            ? d.side === 0
              ? 42
              : 238
            : d.side === 0
              ? 64
              : 216;
      const yBase =
        d.totalOnSide === 1 ? 78 : d.slotIndex === 0 ? 47 : 109;
      return { x: xBase, y: yBase };
    };

    // Initialize positions
    simDots.forEach((d) => {
      const home = getHomePos(d);
      d.curX = home.x;
      d.curY = home.y;
    });

    let hitterIdx = seedPhase % 2 === 0 ? 0 : simDots.length - 1;
    const findReceiverIdx = (nextSide: 0 | 1) => {
      const candidates = simDots
        .map((d, idx) => ({ d, idx }))
        .filter((item) => item.d.side === nextSide);
      if (candidates.length === 0) return 0;
      return candidates[Math.floor(Math.random() * candidates.length)].idx;
    };

    let receiverIdx = findReceiverIdx(simDots[hitterIdx].side === 0 ? 1 : 0);
    let fromX = simDots[hitterIdx].curX;
    let fromY = simDots[hitterIdx].curY;
    let targetX = simDots[receiverIdx].curX;
    let targetY = simDots[receiverIdx].curY;
    let progress = ((seedPhase % 60) / 100);
    let arcPeak = isPlaying ? (rallyMode === "drive" ? 10 : 20) : 16;
    let curveY = 0;

    let pulseX = fromX;
    let pulseY = fromY;
    let pulseAge = 1; // 0..1

    const trail: { x: number; y: number }[] = [];
    let animId = 0;
    let lastTime = performance.now();

    const pickNextShot = () => {
      hitterIdx = receiverIdx;
      const hitter = simDots[hitterIdx];
      const nextSide: 0 | 1 = hitter.side === 0 ? 1 : 0;

      fromX = hitter.curX;
      fromY = hitter.curY;

      pulseX = fromX;
      pulseY = fromY;
      pulseAge = 0;

      // Check if user clicked on the court to aim a custom shot!
      if (customTargetRef.current && customTargetRef.current.side === nextSide) {
        const custom = customTargetRef.current;
        customTargetRef.current = null;
        // Find closest player dot on nextSide
        let bestIdx = findReceiverIdx(nextSide);
        let bestDist = Infinity;
        simDots.forEach((d, idx) => {
          if (d.side === nextSide) {
            const dist = Math.hypot(d.curX - custom.x, d.curY - custom.y);
            if (dist < bestDist) {
              bestDist = dist;
              bestIdx = idx;
            }
          }
        });
        receiverIdx = bestIdx;
        targetX = custom.x;
        targetY = custom.y;
        arcPeak = 11; // crisp smash shot
        curveY = (Math.random() - 0.5) * 8;
        return;
      }

      receiverIdx = findReceiverIdx(nextSide);
      const rec = simDots[receiverIdx];
      const recHome = getHomePos(rec);

      if (!isPlaying) {
        targetX = recHome.x + (Math.random() - 0.5) * 18;
        targetY = 78 + (Math.random() - 0.5) * 44;
        arcPeak = 16;
        curveY = (Math.random() - 0.5) * 6;
        return;
      }

      const spreadX = rallyMode === "dink" ? 14 : 26;
      const spreadY = rec.totalOnSide === 1 ? 46 : 24;

      const rawX = recHome.x + (Math.random() - 0.5) * spreadX * 2;
      const rawY = recHome.y + (Math.random() - 0.5) * spreadY * 2;

      targetX =
        nextSide === 0
          ? Math.max(32, Math.min(100, rawX))
          : Math.max(180, Math.min(248, rawX));
      targetY = Math.max(26, Math.min(130, rawY));

      // Occasionally mix in an overhead lob even in dink/balanced mode
      const isLob = rallyMode !== "drive" && Math.random() < 0.16;
      if (isLob) {
        targetX = nextSide === 0 ? 42 : 238;
        arcPeak = 34;
      } else {
        arcPeak =
          rallyMode === "drive" ? 9 : rallyMode === "dink" ? 15 : 21;
      }
      curveY = (Math.random() - 0.5) * 10;
    };

    const speedPerSec = !isPlaying
      ? 0.58
      : rallyMode === "drive"
        ? 1.48
        : rallyMode === "dink"
          ? 1.12
          : 0.96;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      progress += dt * speedPerSec;
      if (progress >= 1) {
        progress = 0;
        pickNextShot();
      }

      // Smooth ease slightly at apex for realistic air drag
      const t = progress;
      const sinArc = Math.sin(Math.PI * t);
      const groundX = fromX + (targetX - fromX) * t;
      const groundY = fromY + (targetY - fromY) * t + curveY * sinArc;
      const zLift = arcPeak * sinArc;

      const visualBallX = groundX;
      const visualBallY = groundY - zLift * 0.42;

      // Update player dot positions smoothly
      simDots.forEach((d, idx) => {
        const home = getHomePos(d);
        let goalX = home.x;
        let goalY = home.y;

        if (idx === receiverIdx) {
          // Receiver glides smoothly to intercept the incoming ball
          const urgency = Math.min(1, 0.25 + t * 0.85);
          goalX = home.x + (targetX - home.x) * urgency;
          goalY = home.y + (targetY - home.y) * urgency;
        } else {
          // Ready split-step micro-motion on court
          const sway = Math.sin(now * 0.0032 + idx * 1.9);
          goalX = home.x + sway * 2.4;
          goalY = home.y + Math.cos(now * 0.0027 + idx * 1.4) * 3.1;
        }

        const followRate = idx === receiverIdx ? 7.2 : 3.6;
        d.curX += (goalX - d.curX) * Math.min(1, dt * followRate);
        d.curY += (goalY - d.curY) * Math.min(1, dt * followRate);

        const gEl = dotGroupRefs.current[idx];
        if (gEl) {
          gEl.setAttribute("transform", `translate(${d.curX.toFixed(2)}, ${d.curY.toFixed(2)})`);
        }
      });

      // Update ball & shadow DOM attributes directly
      if (ballRef.current) {
        ballRef.current.setAttribute("cx", visualBallX.toFixed(2));
        ballRef.current.setAttribute("cy", visualBallY.toFixed(2));
        const rScale = 3.9 + (zLift / 35) * 1.1;
        ballRef.current.setAttribute("r", rScale.toFixed(2));
      }
      if (ballGlowRef.current) {
        ballGlowRef.current.setAttribute("cx", visualBallX.toFixed(2));
        ballGlowRef.current.setAttribute("cy", visualBallY.toFixed(2));
      }
      if (ballShadowRef.current) {
        ballShadowRef.current.setAttribute("cx", groundX.toFixed(2));
        ballShadowRef.current.setAttribute("cy", (groundY + 2.5).toFixed(2));
        const shadowOpacity = Math.max(0.14, 0.46 - zLift * 0.008);
        ballShadowRef.current.setAttribute("opacity", shadowOpacity.toFixed(2));
      }

      // Comet trail
      trail.push({ x: visualBallX, y: visualBallY });
      const maxTrail = isPlaying ? (rallyMode === "drive" ? 9 : 6) : 4;
      while (trail.length > maxTrail) {
        trail.shift();
      }
      if (trailPathRef.current && trail.length > 1) {
        const pts = trail
          .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
          .join(" ");
        trailPathRef.current.setAttribute("points", pts);
      }

      // Contact pulse ring animation
      if (pulseAge < 1) {
        pulseAge = Math.min(1, pulseAge + dt * 2.6);
        if (pulseRingRef.current) {
          pulseRingRef.current.setAttribute("cx", pulseX.toFixed(2));
          pulseRingRef.current.setAttribute("cy", pulseY.toFixed(2));
          pulseRingRef.current.setAttribute(
            "r",
            (6 + pulseAge * 14).toFixed(2),
          );
          pulseRingRef.current.setAttribute(
            "opacity",
            ((1 - pulseAge) * 0.72).toFixed(2),
          );
        }
      } else if (pulseRingRef.current) {
        pulseRingRef.current.setAttribute("opacity", "0");
      }

      animId = requestAnimationFrame(frame);
    };

    animId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(animId);
  }, [courtId, dotRoster, rallyMode, status]);

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (status === "available" && onCourtClick) {
      onCourtClick();
      return;
    }
    if (!interactive || status !== "playing" || !svgRef.current) return;

    const rect = svgRef.current.getBoundingClientRect();
    const scaleX = 280 / rect.width;
    const scaleY = 156 / rect.height;
    const clickX = (e.clientX - rect.left) * scaleX;
    const clickY = (e.clientY - rect.top) * scaleY;

    const side: 0 | 1 = clickX < 140 ? 0 : 1;
    const clampedX =
      side === 0
        ? Math.max(30, Math.min(102, clickX))
        : Math.max(178, Math.min(250, clickX));
    const clampedY = Math.max(24, Math.min(132, clickY));

    customTargetRef.current = { x: clampedX, y: clampedY, side };
  };

  const isMaintenance = status === "maintenance";
  const isAvailable = status === "available";

  return (
    <div className={`relative select-none ${className}`}>
      {/* Hover tooltip for any player dot */}
      {hoveredDot && (
        <div className="pointer-events-none absolute top-2 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-900/92 px-3 py-1 text-[11px] font-medium text-white shadow-md backdrop-blur-xs">
          <span
            className={`mr-1.5 inline-block h-2 w-2 rounded-full ${
              hoveredDot.side === 0 ? "bg-sky-400" : "bg-amber-400"
            }`}
          />
          <span>{hoveredDot.name}</span>
          <span className="mx-1.5 text-slate-400">·</span>
          <span className="font-mono text-[10px] text-emerald-300">
            {hoveredDot.skill}
          </span>
          <span className="ml-1.5 text-[10px] text-slate-300">
            ({hoveredDot.record})
          </span>
        </div>
      )}

      <svg
        ref={svgRef}
        viewBox="0 0 280 156"
        onClick={handleSvgClick}
        className={`w-full h-auto block rounded-xl overflow-hidden transition-transform duration-200 ${
          status === "available"
            ? "cursor-pointer hover:scale-[1.01]"
            : status === "playing"
              ? "cursor-crosshair"
              : "cursor-default"
        }`}
        role="img"
        aria-label={`Mini pickleball court ${courtId} (${status})`}
      >
        <defs>
          {/* Outer Court Apron Gradient */}
          <linearGradient id={`apron-${courtId}`} x1="0" y1="0" x2="1" y2="1">
            <stop
              offset="0%"
              stopColor={
                isMaintenance
                  ? "#334155"
                  : isAvailable
                    ? "#0F766E"
                    : "#0F172A"
              }
            />
            <stop
              offset="100%"
              stopColor={
                isMaintenance
                  ? "#1E293B"
                  : isAvailable
                    ? "#115E59"
                    : "#1E293B"
              }
            />
          </linearGradient>

          {/* Service Court Surface Gradient */}
          <linearGradient id={`surface-${courtId}`} x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0%"
              stopColor={
                isMaintenance
                  ? "#475569"
                  : isAvailable
                    ? "#0284C7"
                    : "#0369A1"
              }
            />
            <stop
              offset="100%"
              stopColor={
                isMaintenance
                  ? "#334155"
                  : isAvailable
                    ? "#0369A1"
                    : "#075985"
              }
            />
          </linearGradient>

          {/* Kitchen Non-Volley Zone Gradient */}
          <linearGradient id={`kitchen-${courtId}`} x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0%"
              stopColor={
                isMaintenance
                  ? "#64748B"
                  : isAvailable
                    ? "#10B981"
                    : "#0D9488"
              }
            />
            <stop
              offset="100%"
              stopColor={
                isMaintenance
                  ? "#475569"
                  : isAvailable
                    ? "#059669"
                    : "#0F766E"
              }
            />
          </linearGradient>

          {/* Maintenance hazard stripe pattern */}
          <pattern
            id={`hazard-${courtId}`}
            width="12"
            height="12"
            patternTransform="rotate(45 0 0)"
            patternUnits="userSpaceOnUse"
          >
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="12"
              stroke="#F59E0B"
              strokeWidth="4"
              strokeOpacity="0.18"
            />
          </pattern>
        </defs>

        {/* Court Apron Background */}
        <rect
          x="0"
          y="0"
          width="280"
          height="156"
          rx="12"
          fill={`url(#apron-${courtId})`}
        />

        {/* Subtle Stadium Border Line */}
        <rect
          x="4"
          y="4"
          width="272"
          height="148"
          rx="9"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.08"
          strokeWidth="1"
        />

        {/* Playing Surface Base (20ft x 44ft scaled) */}
        <rect
          x="24"
          y="18"
          width="232"
          height="120"
          rx="2"
          fill={`url(#surface-${courtId})`}
        />

        {/* Non-Volley Zone ("The Kitchen") Both Sides */}
        <rect
          x="104"
          y="18"
          width="72"
          height="120"
          fill={`url(#kitchen-${courtId})`}
        />

        {/* Maintenance Diagonal Hazard Overlay */}
        {isMaintenance && (
          <rect
            x="24"
            y="18"
            width="232"
            height="120"
            fill={`url(#hazard-${courtId})`}
          />
        )}

        {/* Crisp Pickleball Court White Markings */}
        <g
          stroke="#FFFFFF"
          strokeOpacity={isMaintenance ? 0.45 : 0.92}
          strokeWidth="1.75"
          fill="none"
        >
          {/* Outer court boundary */}
          <rect x="24" y="18" width="232" height="120" />
          {/* Left Kitchen NVZ line */}
          <line x1="104" y1="18" x2="104" y2="138" />
          {/* Right Kitchen NVZ line */}
          <line x1="176" y1="18" x2="176" y2="138" />
          {/* Left service centerline */}
          <line x1="24" y1="78" x2="104" y2="78" />
          {/* Right service centerline */}
          <line x1="176" y1="78" x2="256" y2="78" />
        </g>

        {/* Subtle Team Side Labels on Apron */}
        {status === "playing" && (
          <>
            <text
              x="64"
              y="12.5"
              textAnchor="middle"
              fill="#7DD3FC"
              fillOpacity="0.8"
              fontSize="7.5"
              fontWeight="700"
              letterSpacing="0.08em"
            >
              TEAM A
            </text>
            <text
              x="216"
              y="12.5"
              textAnchor="middle"
              fill="#FCD34D"
              fillOpacity="0.85"
              fontSize="7.5"
              fontWeight="700"
              letterSpacing="0.08em"
            >
              TEAM B
            </text>
          </>
        )}

        {/* Net Shadow on Kitchen Surface */}
        <line
          x1="143"
          y1="16"
          x2="143"
          y2="140"
          stroke="#020617"
          strokeOpacity="0.26"
          strokeWidth="3.5"
        />

        {/* Center Net Mesh & White Net Tape */}
        <line
          x1="140"
          y1="13"
          x2="140"
          y2="143"
          stroke="#F8FAFC"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <line
          x1="140"
          y1="15"
          x2="140"
          y2="141"
          stroke="#0F172A"
          strokeWidth="1"
          strokeDasharray="2 2"
          opacity="0.35"
        />
        {/* Top & Bottom Net Posts */}
        <circle cx="140" cy="13" r="3.2" fill="#E2E8F0" stroke="#0F172A" strokeWidth="1" />
        <circle cx="140" cy="143" r="3.2" fill="#E2E8F0" stroke="#0F172A" strokeWidth="1" />

        {/* Live Animated Entities (Player Dots + Ball + Trail) */}
        {!isMaintenance && (
          <>
            {/* Contact Impact Halo */}
            <circle
              ref={pulseRingRef}
              cx="64"
              cy="78"
              r="8"
              fill="none"
              stroke="#FEF08A"
              strokeWidth="1.6"
              opacity="0"
            />

            {/* Player Dots (Team A = Sky Glow Dots, Team B = Coral/Amber Glow Dots) */}
            {dotRoster.map((dot, idx) => {
              const isWarmup = status === "available";
              const coreColor =
                dot.side === 0
                  ? isWarmup
                    ? "#BAE6FD"
                    : "#38BDF8"
                  : isWarmup
                    ? "#FDE68A"
                    : "#FB923C";
              const haloColor =
                dot.side === 0 ? "#38BDF8" : "#F59E0B";

              return (
                <g
                  key={dot.id}
                  ref={(el) => {
                    dotGroupRefs.current[idx] = el;
                  }}
                  transform={`translate(${dot.x}, ${dot.y})`}
                  onMouseEnter={() => setHoveredDot(dot)}
                  onMouseLeave={() => setHoveredDot(null)}
                  className="cursor-pointer"
                >
                  {/* Ground drop shadow under player marker */}
                  <ellipse
                    cx="0"
                    cy="5.5"
                    rx={isWarmup ? 6.2 : 8.2}
                    ry={isWarmup ? 2.6 : 3.2}
                    fill="#020617"
                    opacity={isWarmup ? 0.2 : 0.35}
                  />
                  {/* Larger team aura keeps each player easy to spot during rallies */}
                  <circle
                    cx="0"
                    cy="0"
                    r={isWarmup ? 8.5 : 13}
                    fill={haloColor}
                    opacity={isWarmup ? 0.2 : 0.34}
                  />
                  {/* One bright marker for each player in the active game */}
                  <circle
                    cx="0"
                    cy="0"
                    r={isWarmup ? 5.2 : 8}
                    fill={coreColor}
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                    opacity={isWarmup ? 0.8 : 1}
                  />
                  {/* Tiny specular highlight inside dot */}
                  <circle
                    cx="-1.6"
                    cy="-1.6"
                    r="1.5"
                    fill="#FFFFFF"
                    opacity="0.75"
                  />
                </g>
              );
            })}

            {/* Ball Motion Comet Trail */}
            <polyline
              ref={trailPathRef}
              fill="none"
              stroke="#FEF08A"
              strokeWidth={status === "playing" ? "2.8" : "1.8"}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={status === "playing" ? "0.45" : "0.25"}
            />

            {/* Ball Ground Shadow */}
            <ellipse
              ref={ballShadowRef}
              cx="140"
              cy="80"
              rx="4.2"
              ry="2.1"
              fill="#020617"
              opacity="0.35"
            />

            {/* Ball Outer Optic Glow */}
            <circle
              ref={ballGlowRef}
              cx="140"
              cy="78"
              r="7.5"
              fill="#FDE047"
              opacity={status === "playing" ? "0.32" : "0.18"}
            />

            {/* Optic Yellow Pickleball Dot */}
            <circle
              ref={ballRef}
              cx="140"
              cy="78"
              r="4.1"
              fill="#FACC15"
              stroke="#FEF9C3"
              strokeWidth="1.2"
            />
          </>
        )}

        {/* Maintenance Center Badge on Court */}
        {isMaintenance && (
          <g transform="translate(140, 78)">
            <rect
              x="-58"
              y="-15"
              width="116"
              height="30"
              rx="15"
              fill="#0F172A"
              fillOpacity="0.84"
              stroke="#F59E0B"
              strokeOpacity="0.5"
              strokeWidth="1.2"
            />
            <text
              x="0"
              y="3.5"
              textAnchor="middle"
              fill="#FCD34D"
              fontSize="9.5"
              fontWeight="700"
              letterSpacing="0.06em"
            >
              COURT MAINTENANCE
            </text>
          </g>
        )}
      </svg>

      {/* Subtle Interactive Hint Badge on Hover for Active Court */}
      {status === "playing" && interactive && !hoveredDot && (
        <div className="pointer-events-none absolute right-2.5 bottom-2 rounded-md bg-slate-950/60 px-2 py-0.5 text-[10px] font-medium text-slate-200 opacity-85 backdrop-blur-xs">
          Click court to aim shot · Hover dots
        </div>
      )}
      {status === "available" && interactive && !hoveredDot && (
        <div className="pointer-events-none absolute right-2.5 bottom-2 rounded-md bg-emerald-950/65 px-2 py-0.5 text-[10px] font-medium text-emerald-100 backdrop-blur-xs">
          Warm-up idle · Click to assign
        </div>
      )}
    </div>
  );
}
