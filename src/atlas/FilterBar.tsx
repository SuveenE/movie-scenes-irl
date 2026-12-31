import { Check, ChevronDown } from 'lucide-react'
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { chartLimits, easeOrders, type Filters } from '../catalog/filters'
import { angleLabels, angles, decades, scores } from './discovery'
import './filters.css'

type MenuProps = {
  label: string
  summary: string
  active: boolean
  clear?: () => void
  children: (close: () => void) => ReactNode
}

function FilterMenu({ label, summary, active, clear, children }: MenuProps) {
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const id = useId()
  function close() {
    setOpen(false)
    button.current?.focus({preventScroll: true})
  }

  useLayoutEffect(() => {
    if (!open) return
    const trigger = button.current!
    const menu = panel.current!
    const {top, bottom} = trigger.parentElement!.getBoundingClientRect()
    const below = window.innerHeight - bottom
    const above = below < menu.offsetHeight + 16 && top > below
    if (above) menu.classList.add('opens-up')
    menu.style.maxHeight = Math.max(132, Math.min(332, (above ? top : below) - 16)) + 'px'
    const dismiss = (e: Event) => {
      if (!trigger.parentElement?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
    }
  }, [open])

  return <div className="filter-menu" onKeyDown={e => {
    if (open && e.key === 'Escape') close()
  }}>
    <span id={id + '-label'}>{label}</span>
    <button className="filter-trigger" ref={button} aria-expanded={open} aria-controls={open ? id : undefined}
      aria-labelledby={id + '-label ' + id + '-summary'} data-active={active} onClick={() => setOpen(!open)}>
      <span id={id + '-summary'}>{summary}</span><ChevronDown aria-hidden="true" />
    </button>
    {open && <div ref={panel} id={id} role="group" aria-label={label} className="filter-menu-panel">
      <div className="filter-options">{children(close)}</div>
      {clear && <div className="filter-actions">
        <button disabled={!active} onClick={clear}>Clear</button>
        <button onClick={close}>Done</button>
      </div>}
    </div>}
  </div>
}

function Choices<T extends string | number>({ options, selected, label, onChange }: {
  options: T[]
  selected: T[]
  label: (option: T) => string
  onChange: (selection: T[]) => void
}) {
  return options.map(value => {
    const checked = selected.includes(value)
    return <label key={value}>
      <input type="checkbox" checked={checked} onChange={() =>
        onChange(checked ? selected.filter(item => item !== value) : [...selected, value])} />
      {label(value)}
    </label>
  })
}

function orderLabel(order: Filters['sort']) {
  if (order === 'easiest') return 'Easiest first'
  if (order === 'hardest') return 'Hardest first'
  return 'Default order'
}

export function FilterBar({ filters, change, clear, research = false, local = false }: {
  filters: Filters
  change: (patch: Partial<Filters>) => void
  clear: () => void
  research?: boolean
  local?: boolean
}) {
  const { ease, angle, decade, imdb, framesOnly, sort } = filters
  const selected = ease === 'easy' ? [5, 4] : ease
  const active = filters.quick || decade.length || imdb || (!research && (selected.length || angle.length || framesOnly || sort))
  return <div className={research ? 'scene-filters research-filters' : 'scene-filters'}>
    {!research && <FilterMenu label="Ease of recreation" active={!!selected.length} clear={() => change({ease: []})}
      summary={ease === 'easy' ? '4–5 · Easy' : !selected.length ? 'All scores' :
        selected.length > 2 ? selected.length + ' scores' : selected.length === 2 ? selected[1] + ' or ' + selected[0] : selected[0] + ' / 5'}>
      {() => <>
        <Choices options={scores} selected={selected} onChange={ease => change({ease})}
          label={n => n + ' / 5' + (n === 5 ? ' · Easiest' : n === 1 ? ' · Hardest' : '')} />
        <button className="easy-preset" onClick={() => change({ease: 'easy'})}>Easy shots only · 4–5</button>
      </>}
    </FilterMenu>}
    <FilterMenu label="Release decade" active={!!decade.length} clear={() => change({decade: []})}
      summary={!decade.length ? 'All decades' : decade.length === 1 ? decade[0] + 's' : decade.length + ' decades'}>
      {() => <Choices options={decades} selected={decade} label={year => year + 's'} onChange={decade => change({decade})} />}
    </FilterMenu>
    {!research && <FilterMenu label="Location photo" active={!!angle.length} clear={() => change({angle: []})}
      summary={!angle.length ? 'All angles' : angle.length === 1 ? angleLabels[angle[0]] : angle.length + ' angles'}>
      {() => <Choices options={angles} selected={angle} label={key => angleLabels[key]} onChange={angle => change({angle})} />}
    </FilterMenu>}
    <FilterMenu label="IMDb chart" active={!!imdb} summary={imdb ? 'Top ' + imdb : 'All films'}>
      {close => [undefined, ...chartLimits].map(limit =>
        <button key={limit ?? 'all'} aria-pressed={imdb === limit} onClick={() => {change({imdb: limit}); close()}}>
          {limit ? 'Top ' + limit : 'All films'}{imdb === limit && <Check aria-hidden="true" />}
        </button>)}
    </FilterMenu>
    {!research && <FilterMenu label="Sort by" active={!!sort} summary={orderLabel(sort)}>
      {close => [undefined, ...easeOrders].map(value =>
        <button key={value ?? 'default'} aria-pressed={sort === value} onClick={() => { change({sort: value}); close() }}>
          {orderLabel(value)}{sort === value && <Check aria-hidden="true" />}
        </button>)}
    </FilterMenu>}
    {!research && <label className="filter-frames">
      <input type="checkbox" checked={framesOnly} onChange={e => change({framesOnly: e.target.checked})} />
      Film frames only
    </label>}
    {!research && !local && <label className="filter-quick">
      <input type="checkbox" checked={!!filters.quick} onChange={e => change({quick: e.target.checked})} />
      Quick picks
    </label>}
    {!!active && <button className="filter-reset" onClick={clear}>Clear filters</button>}
  </div>
}
