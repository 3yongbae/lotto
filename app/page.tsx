'use client';

import { useEffect, useRef, useState } from 'react';
import {
  TICKET_PRICE,
  TICKETS_PER_WEEK,
  generateNumbers,
  simulateLottery,
  toggleSelection,
  type SimulationResult,
} from './simulation';

const ANIMATION_MS = 5_200;

type Phase = 'selecting' | 'running' | 'result';

const numberFormatter = new Intl.NumberFormat('ko-KR');
const currencyFormatter = new Intl.NumberFormat('ko-KR', {
  style: 'currency',
  currency: 'KRW',
  maximumFractionDigits: 0,
});

function ballTone(number: number) {
  if (number <= 10) return 'yellow';
  if (number <= 20) return 'blue';
  if (number <= 30) return 'red';
  if (number <= 40) return 'gray';
  return 'green';
}

function LottoBall({ number, small = false }: { number: number; small?: boolean }) {
  return (
    <span className={`lotto-ball ${ballTone(number)} ${small ? 'small' : ''}`}>
      {number}
    </span>
  );
}

function formatYears(weeks: number) {
  const years = weeks / 52.1429;
  if (years < 1) return `${Math.max(1, Math.round(weeks / 4.345))}개월`;
  return `약 ${numberFormatter.format(Math.round(years))}년`;
}

export default function Home() {
  const [selected, setSelected] = useState<number[]>([]);
  const [phase, setPhase] = useState<Phase>('selecting');
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [displayedWeek, setDisplayedWeek] = useState(0);
  const animationRef = useRef<number | null>(null);
  const startedAtRef = useRef(0);

  useEffect(() => {
    return () => {
      if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
    };
  }, []);

  function toggleNumber(number: number) {
    if (phase !== 'selecting') return;
    setSelected((current) => toggleSelection(current, number));
  }

  function autoSelect() {
    if (phase === 'selecting') setSelected(generateNumbers());
  }

  function finishSimulation(nextResult: SimulationResult) {
    if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
    animationRef.current = null;
    setDisplayedWeek(nextResult.winningWeek);
    setPhase('result');
  }

  function startSimulation() {
    if (selected.length !== 6) return;
    const nextResult = simulateLottery(selected);
    setResult(nextResult);
    setDisplayedWeek(1);
    setPhase('running');
    startedAtRef.current = performance.now();

    const animate = (now: number) => {
      const progress = Math.min((now - startedAtRef.current) / ANIMATION_MS, 1);
      const eased = 1 - Math.pow(1 - progress, 3.2);
      setDisplayedWeek(
        Math.max(1, Math.floor(1 + (nextResult.winningWeek - 1) * eased)),
      );
      if (progress < 1) animationRef.current = requestAnimationFrame(animate);
      else finishSimulation(nextResult);
    };

    animationRef.current = requestAnimationFrame(animate);
  }

  function reset() {
    if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
    animationRef.current = null;
    setSelected([]);
    setResult(null);
    setDisplayedWeek(0);
    setPhase('selecting');
  }

  const shownTickets = displayedWeek * TICKETS_PER_WEEK;
  const shownCost = shownTickets * TICKET_PRICE;

  return (
    <main className="site-shell">
      <div className="ambient ambient-one" aria-hidden="true" />
      <div className="ambient ambient-two" aria-hidden="true" />

      <header className="site-header">
        <a className="brand" href="#top" aria-label="일등까지 처음으로">
          <span className="brand-mark">6</span>
          <span>일등까지</span>
        </a>
        <div className="probability-chip">
          <span className="live-dot" />
          1게임 확률 1 / 8,145,060
        </div>
      </header>

      <section className="hero" id="top">
        <p className="eyebrow">LOTTO 6/45 · PROBABILITY LAB</p>
        <h1>
          1등은 정말
          <br />
          <em>얼마나 멀리</em> 있을까?
        </h1>
        <p className="hero-copy">
          직접 고른 한 게임과 자동 99게임을 매주 구매합니다.
          <br className="desktop-break" /> 100게임 중 1등이 나올 때까지 시간을 달려보세요.
        </p>
      </section>

      <div className="workspace">
        <section className="simulator-card" aria-live="polite">
          {phase === 'selecting' && (
            <div className="select-panel">
              <div className="panel-heading">
                <div>
                  <span className="step-label">STEP 01</span>
                  <h2>나의 번호 6개를 골라주세요</h2>
                </div>
                <button className="text-button" type="button" onClick={autoSelect}>
                  자동으로 고르기
                </button>
              </div>

              <div className="number-grid" aria-label="로또 번호 선택">
                {Array.from({ length: 45 }, (_, index) => index + 1).map((number) => {
                  const isSelected = selected.includes(number);
                  const isUnavailable = !isSelected && selected.length === 6;
                  return (
                    <button
                      key={number}
                      className={`number-button ${isSelected ? 'selected' : ''}`}
                      type="button"
                      aria-pressed={isSelected}
                      aria-label={`${number}번${isSelected ? ' 선택됨' : ''}`}
                      disabled={isUnavailable}
                      onClick={() => toggleNumber(number)}
                    >
                      {number}
                    </button>
                  );
                })}
              </div>

              <div className="selection-dock">
                <div className="chosen-numbers" aria-label={`선택한 번호 ${selected.length}개`}>
                  {selected.length === 0 && <span className="empty-selection">번호를 눌러 담아보세요</span>}
                  {selected.map((number) => <LottoBall key={number} number={number} small />)}
                </div>
                <div className="selection-count"><strong>{selected.length}</strong> / 6</div>
              </div>

              <button
                className="primary-button"
                type="button"
                disabled={selected.length !== 6}
                onClick={startSimulation}
              >
                <span>1등까지 출발하기</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          )}

          {phase === 'running' && result && (
            <div className="running-panel">
              <div className="running-orbit" aria-hidden="true">
                <span className="orbit-ring ring-one" />
                <span className="orbit-ring ring-two" />
                <span className="running-ball">6</span>
              </div>
              <p className="running-label"><span className="live-dot" /> 매주 100게임 구매 중</p>
              <div className="week-counter">
                <strong>{numberFormatter.format(displayedWeek)}</strong>
                <span>주째</span>
              </div>
              <p className="time-equivalent">시간으로 환산하면 {formatYears(displayedWeek)}</p>
              <div className="running-stats">
                <div><span>구매한 게임</span><strong>{numberFormatter.format(shownTickets)}장</strong></div>
                <div><span>누적 구매액</span><strong>{currencyFormatter.format(shownCost)}</strong></div>
              </div>
              <button className="skip-button" type="button" onClick={() => finishSimulation(result)}>
                결과까지 건너뛰기
              </button>
            </div>
          )}

          {phase === 'result' && result && (
            <div className="result-panel">
              <p className="result-kicker">드디어, 1등입니다</p>
              <h2>{numberFormatter.format(result.winningWeek)}주 만에 만났어요</h2>
              <p className="result-years">현실의 시간으로 <strong>{formatYears(result.winningWeek)}</strong></p>

              <div className="winning-box">
                <span className="winning-label">최종 당첨 번호</span>
                <div className="winning-balls">
                  {result.winningNumbers.map((number) => <LottoBall key={number} number={number} />)}
                </div>
                <div className="winner-source">
                  <span className={result.winningGame === 1 ? 'source-user' : 'source-auto'}>
                    {result.winningGame === 1 ? '내가 고른 번호' : `자동 ${result.winningGame - 1}번`}
                  </span>
                  게임에서 당첨
                </div>
              </div>

              <div className="result-stats">
                <div><span>총 구매 기간</span><strong>{numberFormatter.format(result.winningWeek)}주</strong></div>
                <div><span>총 구매 게임</span><strong>{numberFormatter.format(result.totalTickets)}장</strong></div>
                <div className="cost-stat"><span>총 구매액</span><strong>{currencyFormatter.format(result.totalCost)}</strong></div>
              </div>

              <div className="result-actions">
                <button className="primary-button" type="button" onClick={startSimulation}>
                  같은 번호로 다시 달리기 <span aria-hidden="true">↻</span>
                </button>
                <button className="secondary-button" type="button" onClick={reset}>번호 새로 고르기</button>
              </div>
            </div>
          )}
        </section>

        <aside className="plan-card">
          <span className="plan-overline">WEEKLY PLAN</span>
          <h2>매주 100게임</h2>
          <p>당신의 선택 한 줄에<br />99개의 자동 번호를 더합니다.</p>
          <div className="ticket-stack" aria-hidden="true">
            <div className="ticket ticket-back" />
            <div className="ticket ticket-mid" />
            <div className="ticket ticket-front">
              <span>LOTTO 6/45</span>
              <strong>100</strong>
              <small>GAMES / WEEK</small>
            </div>
          </div>
          <dl className="plan-details">
            <div><dt>내 번호</dt><dd>1게임</dd></div>
            <div><dt>자동 번호</dt><dd>99게임</dd></div>
            <div><dt>매주 구매액</dt><dd>₩100,000</dd></div>
          </dl>
          <div className="chance-note">
            <span>주간 1등 확률</span>
            <strong>약 1 / 81,451</strong>
          </div>
        </aside>
      </div>

      <footer>
        <p><span aria-hidden="true">ⓘ</span> 이 시뮬레이션은 확률 체험용이며 실제 당첨을 예측하지 않습니다.</p>
        <p>모든 번호 조합의 당첨 확률은 동일합니다.</p>
      </footer>
    </main>
  );
}
