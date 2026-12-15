// Bar width (percent) of each company group in the panel, scaled to the largest group of
// all. The list order puts N/A last, so the first group is not always the largest.
const withBarWidths = (companies) => {
  const max = Math.max(0, ...companies.map((company) => company.count));
  return companies.map((company) => ({
    ...company,
    width: (company.count / max) * 100,
  }));
};

module.exports = { withBarWidths };
