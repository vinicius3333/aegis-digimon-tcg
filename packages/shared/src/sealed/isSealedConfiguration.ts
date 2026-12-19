import { findBoosterProduct } from "#shared/packOpening/findBoosterProduct";
import { isSealedProductAvailable } from "#shared/sealed/isSealedProductAvailable";
import { isStoredSealedConfiguration } from "#shared/sealed/isStoredSealedConfiguration";
import type { SealedConfiguration } from "#shared/sealed/SealedContracts";

export function isSealedConfiguration(value: unknown): value is SealedConfiguration {
  if (!isStoredSealedConfiguration(value)) {
    return false;
  }
  const product = findBoosterProduct(value.setId);
  return (
    !!product &&
    isSealedProductAvailable({ product }) &&
    value.collationVersion === product.collationVersion &&
    value.catalogVersion === product.catalogVersion
  );
}
