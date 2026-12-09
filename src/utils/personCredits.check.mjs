// The fork's person page role line, ported from its Jest tests for the Enact app.
//   node --conditions=browser src/utils/personCredits.check.mjs
import { describe, test, expect, jest, beforeEach, afterEach, run, allowExtensionlessImports } from '../../scripts/miniJest.mjs'

await allowExtensionlessImports()
const { withPersonRoles, personRoleLabel } = await import('./personCredits.js')

describe('withPersonRoles', () => {
  test('the character they play becomes its own line and the cast is let go', () => {
    const [item] = withPersonRoles([{Id: 'm1', People: [
      {Id: 'p2', Role: 'Fry', Type: 'Actor'},
      {Id: 'p1', Role: ' Bender (voice) ', Type: 'Actor'}
    ]}], 'p1')

    expect(item).toEqual({Id: 'm1', Subtitle: 'as Bender (voice)', _personRole: 'as Bender (voice)'})
  })

  test('someone who directed and acted in a title gets both credits', () => {
    // They're listed once per credit.
    const [item] = withPersonRoles([{Id: 'm1', People: [
      {Id: 'p1', Role: '', Type: 'Director'},
      {Id: 'p1', Role: 'Bender', Type: 'Actor'}
    ]}], 'p1')

    expect(item._personRole).toBe('Director \u00b7 as Bender')
  })

  test('a crew credit names the job, or the finer job the server gives', () => {
    expect(withPersonRoles([{Id: 'm1', People: [{Id: 'p1', Type: 'Writer'}]}], 'p1')[0]._personRole).toBe('Writer')
    expect(withPersonRoles([{Id: 'm1', People: [{Id: 'p1', Role: 'Screenplay', Type: 'Writer'}]}], 'p1')[0]._personRole).toBe('Screenplay')
  })

  test('an actor with no character on file gets no line', () => {
    expect(withPersonRoles([{Id: 'm1', People: [{Id: 'p1', Role: '', Type: 'Actor'}]}], 'p1')).toEqual([{Id: 'm1'}])
  })

  test('several roles read as one', () => {
    const [item] = withPersonRoles([{Id: 'm1', People: [{Id: 'p1', Role: 'Wakka\nKimahri\n', Type: 'Actor'}]}], 'p1')
    expect(item.Subtitle).toBe('as Wakka, Kimahri')
  })

  test('no credit leaves the title without a line', () => {
    expect(withPersonRoles([{Id: 'm1', People: [{Id: 'p2', Role: 'Fry'}]}, {Id: 'm2'}], 'p1')).toEqual([{Id: 'm1'}, {Id: 'm2'}])
  })
})

await run('personCredits')
