import BackHeader from "@/components/BackHeader";
import HistorySkeleton from "@/components/skeletons/HistorySkeleton";
import { Flex } from "@chakra-ui/react";

export default function Loading() {
    return (
        <Flex direction="column" h="100dvh" bg="brand.bg">
            <BackHeader title="Discovery History" />
            <HistorySkeleton />
        </Flex>
    );
}
