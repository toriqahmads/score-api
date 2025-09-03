import { BigNumber } from '@ethersproject/bignumber';
import { formatUnits } from '@ethersproject/units';
import { Multicaller } from '../../utils';

export const author = 'mwxtdev';
export const version = '0.1.0';

const abi = [
  'function getTotalUserStaked(address) external view returns (uint256,uint256)'
];

type UserStaked = [
  BigNumber, // totalStaked
  BigNumber // totalEffectiveStaked => totalStaked that has been multiplied by the multiplier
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
    multi.call(address, options.address, 'getTotalUserStaked', [address])
  );
  const result: Record<string, UserStaked> = await multi.execute();

  return Object.fromEntries(
    Object.entries(result).map(([address, userStaked]) => {
      if (userStaked.length < 1) {
        return [address, 0];
      }

      const totalEffectiveStaked = userStaked[1];

      return [
        address,
        parseFloat(formatUnits(totalEffectiveStaked, options.decimals || 18))
      ];
    })
  );
}
