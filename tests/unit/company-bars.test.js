// Bar widths of the company panel: every bar is scaled to the largest group of all,
// whatever the order (N/A is listed last) and whatever is collapsed (review 91ea18d, B4).
const assert = require('node:assert/strict');
const { withBarWidths } = require('../../imports/lib/company-bars');

const widths = (companies) => withBarWidths(companies).map((c) => c.width);

describe('company bar widths', () => {
  it('scales to N/A when it is the largest group, even listed last', () => {
    const companies = [
      { name: 'Alpha', count: 1 },
      { name: 'N/A', count: 3 },
    ];
    assert.deepEqual(widths(companies), [(1 / 3) * 100, 100]);
  });

  it('gives a full bar to every group when all have the same count', () => {
    const companies = [
      { name: 'Alpha', count: 2 },
      { name: 'Beta', count: 2 },
      { name: 'N/A', count: 2 },
    ];
    assert.deepEqual(widths(companies), [100, 100, 100]);
  });

  it('handles a panel with only N/A', () => {
    assert.deepEqual(widths([{ name: 'N/A', count: 4 }]), [100]);
  });

  it('keeps names, counts and order', () => {
    const companies = [
      { name: 'Beta', count: 4 },
      { name: 'Alpha', count: 2 },
    ];
    assert.deepEqual(withBarWidths(companies), [
      { name: 'Beta', count: 4, width: 100 },
      { name: 'Alpha', count: 2, width: 50 },
    ]);
  });

  it('returns an empty list for no groups', () => {
    assert.deepEqual(withBarWidths([]), []);
  });
});
