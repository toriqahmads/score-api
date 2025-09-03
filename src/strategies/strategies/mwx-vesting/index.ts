import { BigNumber } from '@ethersproject/bignumber';
import { formatUnits } from '@ethersproject/units';
import { Multicaller } from '../../utils';

export const author = 'mwxtdev';
export const version = '0.1.0';

const abi = [
  'function getVestingSchedule(address) external view returns (uint256,uint256,uint256,uint256,uint256,uint256,uint256,bool)'
];

type VestingSchedule = [
  BigNumber, // totalVestedAmount
  BigNumber, // releaseAmountAtCliff
  BigNumber, // claimedAmount
  BigNumber, // startTimestamp
  BigNumber, // cliffDuration
  BigNumber, // vestingDuration
  BigNumber, // releaseInterval
  boolean // isActive
];

export async function strategy(
  space,
  network,
  provider,
  addresses,
  options,
  snapshot
): Promise<Record<string, number>> {
  const blockTag = typeof snapshot === 'number' ? snapshot : 'latest';

  const multi = new Multicaller(network, provider, abi, { blockTag });
  addresses.forEach(address =>
    multi.call(address, options.address, 'getVestingSchedule', [address])
  );
  const result: Record<string, VestingSchedule> = await multi.execute();

  return Object.fromEntries(
    Object.entries(result).map(([address, vestingSchedule]) => {
      if (vestingSchedule.length < 1) {
        return [address, 0];
      }

      const totalVestedAmount = vestingSchedule[0];
      const releaseAmountAtCliff = vestingSchedule[1];
      const claimedAmount = vestingSchedule[2];
      const isActive = vestingSchedule[7];

      if (!isActive) {
        return [address, 0];
      }

      const vestedAmount = totalVestedAmount
        .add(releaseAmountAtCliff)
        .sub(claimedAmount);

      return [
        address,
        parseFloat(formatUnits(vestedAmount, options.decimals || 18))
      ];
    })
  );
}
