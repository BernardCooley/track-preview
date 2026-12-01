import BackHeader from "@/components/BackHeader";
import SettingsSkeleton from "@/components/skeletons/SettingsSkeleton";
import { Flex } from "@chakra-ui/react";

export default function Loading() {
    return (
        <Flex direction="column" minH="100dvh" bg="brand.bg">
            <BackHeader title="Settings" />
            <Flex flex={1} direction="column" alignItems="center" px={[4, 6]} py={[6, 8]}>
                <SettingsSkeleton />
            </Flex>
        </Flex>
    );
}
