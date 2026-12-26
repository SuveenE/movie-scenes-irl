import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createSearch } from '../src/catalog/search.ts'

const knight = { id: 'dark-knight', film: 'The Dark Knight', year: 2008, imdb: 'tt0468569', city: 'Chicago', country: 'United States' }
const begins = { ...knight, id: 'begins', film: 'Batman Begins', year: 2005, imdb: 'tt0372784' }
const rises = { id: 'rises', film: 'The Dark Knight Rises', year: 2012, imdb: 'tt1345836', city: 'Jodhpur', country: 'India' }
const musical = { id: 'musical', film: 'Chicago', year: 2002, city: 'Toronto', country: 'Canada' }
const scenes = [musical, knight, rises, begins]
const { destination, search } = createSearch(scenes)

test('a trip to Chicago finds local shoots, while a title and year still find the movie', () => {
  for (const query of ['Chicago', 'Chicago, IL', 'Chicago Illinois', 'Chicago USA', 'Chicago, United States',
    "I'm going to Chicago tomorrow", 'Chicago tomorrow', 'Visiting Chicago this weekend',
    'Movies filmed in Chicago', 'Films shot in Chicago', 'What movies were filmed in Chicago?', 'What are the movies recorded in Chicago?']) {
    assert.deepEqual(destination(query), { city: 'Chicago', country: 'United States' })
    assert.deepEqual(search(scenes, query), [knight, begins])
  }
  assert.equal(destination('Chicago 2002'), undefined)
  assert.deepEqual(search(scenes, 'Chicago 2002'), [musical])
  assert.deepEqual(search(scenes, 'Chicago 2008'), [knight])
})

test('franchise searches work in either order and respect the active collection', () => {
  assert.deepEqual(search(scenes, 'Batman'), [knight, rises, begins])
  for (const query of ['Chicago Batman', 'Batman Chicago', 'Gotham City Chicago', 'Batman in Chicago', 'Batman movies filmed in Chicago']) {
    assert.equal(destination(query)?.city, 'Chicago')
    assert.deepEqual(search(scenes, query), [knight, begins])
  }
  assert.deepEqual(search([begins, knight], 'Batman'), [begins, knight])
  assert.deepEqual(search([rises, musical], 'Chicago'), [])
  assert.deepEqual(search([{ ...knight }], 'Batman Chicago'), [knight])
  assert.deepEqual(search([rises], 'Batman Chicago'), [])
})

test('city spellings combine, ambiguous cities stay distinct, and text search still folds accents', () => {
  const a = { id: 'a', film: 'Manhattan', city: 'New York City', country: 'United States' }
  const b = { ...a, id: 'b', film: 'Elf', city: 'New York' }
  const c = { ...a, id: 'c', film: 'Groundhog Day', city: 'Woodstock' }
  const d = { id: 'd', film: 'Barry Lyndon', city: 'Woodstock', country: 'United Kingdom' }
  const e = { id: 'e', film: 'Amélie', city: 'Paris', country: 'France' }
  const records = [a, b, c, d, e]
  const { search, destination } = createSearch(records)
  for (const query of ['NYC', 'New York', 'New York City']) {
    assert.deepEqual(search(records, query), [a, b])
  }
  assert.equal(destination('Woodstock'), undefined)
  assert.deepEqual(search(records, 'Woodstock'), [c, d])
  assert.deepEqual(search(records, 'Woodstock UK'), [d])
  assert.deepEqual(search(records, 'Woodstock USA'), [c])
  assert.deepEqual(search(records, 'Amelie Paris'), [e])
  assert.deepEqual(search(records, ''), records)
})

test('country abbreviations filter locations without matching part of a word', () => {
  const busan = { id: 'busan', film: 'Train to Busan', city: 'Busan', country: 'South Korea' }
  const records = [...scenes, busan]
  const { search } = createSearch(records)
  for (const query of ['USA', 'US', 'United States']) {
    assert.deepEqual(search(records, query), [knight, begins])
  }
})

test('phrases inside a film title are preserved and franchise numbers do not match release years', () => {
  const bond = { id: 'bond', imdb: 'tt1074638', film: 'Skyfall', city: 'London', country: 'United Kingdom' }
  const london = { id: 'london', city: 'London', country: 'United Kingdom', film: 'London', year: 2007 }
  const lost = { id: 'lost', film: 'Lost in Translation', city: 'Tokyo', country: 'Japan' }
  const bruges = { id: 'bruges', film: 'In Bruges', city: 'Bruges', country: 'Belgium' }
  const records = [bond, london, lost, bruges]
  const { search } = createSearch(records)
  assert.deepEqual(search(records, '007'), [bond])
  assert.deepEqual(search(records, 'James Bond in London'), [bond])
  assert.deepEqual(search(records, 'Lost in Translation'), [lost])
  assert.deepEqual(search(records, 'In Bruges'), [bruges])
})
