import { results } from "./marketing.ts";
import { fares, tick, type World } from "./world.ts";

// One snapshot, four independent copies. Include current queues, paid
// admission budgets, stock, maintenance and every scheduled delivery.
export function forecast(w: World) {
  return fares.map((fee) => {
    const trial = structuredClone(w);
    trial.pricing.fee = fee;
    trial.open = true;
    let lowest = w.cash;
    for (let i = 0; i < 600; i++) {
      tick(trial);
      lowest = Math.min(lowest, trial.cash);
    }
    const tickets = trial.tickets - w.tickets;
    return {
      fee,
      tickets,
      admissions: (tickets + (w.campaign ? w.campaign.discount * (results(trial.campaign!).entered - results(w.campaign).entered) : 0)) / fee,
      sales: trial.sales - w.sales,
      ...(w.funding ? {
        awards: trial.funding!.grants + trial.funding!.management - w.funding.grants - w.funding.management,
        donations: trial.funding!.donations - w.funding.donations,
      } : {}),
      ...(w.amenities?{amenities:trial.amenities!.income-w.amenities.income}:{}),
      ...(w.inns ? { rooms:trial.inns!.income-w.inns.income } : {}),
      ...(w.docent ? { education: trial.docent!.income-w.docent.income } : {}),
      ...(w.retail ? { gifts: trial.retail!.income - w.retail.income } : {}),
      ...(w.balloon?{balloon:trial.balloon!.income-w.balloon.income}:{}),
      ...(w.cable
        ? { cable: (trial.cable?.income ?? 0) - w.cable.income }
        : {}),
      ...(w.transport || w.boat
        ? { rides: (trial.transport?.income ?? 0) - (w.transport?.income ?? 0) +
            (trial.boat?.income ?? 0) - (w.boat?.income ?? 0) }
        : {}),
      ...(w.district?.grant
        ? {
            grant:
              (trial.finance?.totals.sent ?? 0) - (w.finance?.totals.sent ?? 0),
          }
        : {}),
      ...(w.expedition?.backing?.float ? { sponsored: trial.expedition!.backing!.paid - w.expedition.backing.paid } : {}),
      spent: trial.spent - w.spent,
      ...(w.finance?.loan
        ? {
            repayments:
              w.finance.loan.balance - (trial.finance?.loan?.balance ?? 0),
          }
        : {}),
      declined: trial.pricing.declined - w.pricing.declined,
      net: trial.cash - w.cash,
      lowest,
    };
  });
}
