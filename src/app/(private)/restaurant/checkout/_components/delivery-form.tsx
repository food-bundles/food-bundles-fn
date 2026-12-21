/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  User,
  Phone,
  MapPin,
  Navigation,
  X,
  Loader2,
  ExternalLink,
  Info,
  Ticket,
  Gift,
  Tag,
  CheckCircle2,
  Smartphone,
  RefreshCcw,
} from "lucide-react";
import { promoService, IPromoCode } from "@/app/services/promoService";
import { toast } from "sonner";
import RestaurantAvailablePromos from "../../_components/RestaurantAvailablePromos";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCart } from "@/app/contexts/cart-context";
import { useAuth } from "@/app/contexts/auth-context";
import { canTeam } from "@/lib/team-permissions";
import { useVouchers } from "@/app/contexts/VoucherContext";
import { useWallet } from "@/app/contexts/WalletContext";
import { voucherService } from "@/app/services/voucherService";
import {
  checkoutService,
  CheckoutRequest,
} from "@/app/services/checkoutService";
import { paymentMethodService, PaymentMethod as PaymentMethodType } from "@/app/services/paymentMethodService";
import Link from "next/link";
import dynamic from "next/dynamic";
import "leaflet/dist/leaflet.css";
import { Spinner } from "@/components/ui/shadcn-io/spinner";
import { OTPInput } from "@/components/ui/otp-input";
import { Button } from "@/components/ui/button";
import { VerificationModal } from "./verification-modal";
import { Clock } from "lucide-react";
import {
  calculateDeliveryFee,
  DEFAULT_DELIVERY_SETTINGS,
  DeliverySettings,
  deliverySettingsService,
  freeDeliveryHint,
  toDateTimeLocal,
} from "@/lib/delivery-fee";

const MapComponent = dynamic(() => import("./MapComponent"), {
  ssr: false,
  loading: () => (
    <div className="flex-1 rounded border border-gray-300 bg-gray-100 flex items-center justify-center">
      <Spinner variant="ring" className="w-10 h-10" />
    </div>
  ),
});

interface LocationData {
  lat: number;
  lng: number;
}

const parseLocationString = (locationString: string | null): LocationData => {
  if (!locationString) return { lat: -1.9577, lng: 30.0619 };
  const coords = locationString.split(",");
  if (coords.length === 2) {
    const lat = parseFloat(coords[0].trim());
    const lng = parseFloat(coords[1].trim());
    if (!isNaN(lat) && !isNaN(lng)) return { lat, lng };
  }
  return { lat: -1.9577, lng: 30.0619 };
};

const getUserFullAddress = (user: any): string => {
  if (!user) return "";
  const addressParts = [
    user.village,
    user.cell,
    user.sector,
    user.district,
    user.province,
  ].filter(Boolean);
  return addressParts.join(", ");
};

type PaymentMethod = "prepaid" | "momo" | "card" | "voucher";
type PaymentMethodOrEmpty = PaymentMethod | "";

/** Never same-day: the earliest delivery is 24 hours after the order, then any later day or week */
const MIN_DELIVERY_LEAD_MS = 24 * 60 * 60 * 1000;

export function Checkout() {
  const { cart, totalItems, totalQuantity, totalAmount, isLoading } = useCart();
  const { user, isAuthenticated } = useAuth();
  const { myVouchers, getMyVouchers } = useVouchers();
  const { wallet, getMyWallet } = useWallet();
  const [showFlutterwaveInfo, setShowFlutterwaveInfo] = useState(false);
  const [flutterwaveRedirectUrl, setFlutterwaveRedirectUrl] =
    useState<string>("");
  const [showPendingCheckoutModal, setShowPendingCheckoutModal] = useState(false);
  const [pendingCheckoutOrderId, setPendingCheckoutOrderId] = useState("");
  const [checkoutStage, setCheckoutStage] = useState<"redirect" | "pending" | null>(null);
  const [pendingCheckoutNotice, setPendingCheckoutNotice] = useState("");
  const [isCheckingOrder, setIsCheckingOrder] = useState(false);
  const checkoutCheckInFlight = useRef(false);
  const [availableVouchers, setAvailableVouchers] = useState<any[]>([]);
  const [loanSessions, setLoanSessions] = useState<any[]>([]);
  const [isLoadingVouchers, setIsLoadingVouchers] = useState(false);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodType[]>([]);
  const [isLoadingPaymentMethods, setIsLoadingPaymentMethods] = useState(true);
  const [selectedPaymentMethodId, setSelectedPaymentMethodId] = useState<string>("");
  const [walletBalance, setWalletBalance] = useState(0);

  const [formData, setFormData] = useState({
    fullName: "",
    phoneNumber: "",
    momoPhoneNumber: "",
    deliveryAddress: "",
    deliveryInstructions: "",
    location: null as LocationData | null,
    hasSelectedLocationOnMap: false,
    useMapLocation: false,
    cardNumber: "",
    cardCvv: "",
    cardExpiryMonth: "",
    cardExpiryYear: "",
    voucherCode: "",
    loanSessionRrn: "",
  });

  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [tempLocation, setTempLocation] = useState<LocationData | null>(null);

  // UI state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [paymentFailed, setPaymentFailed] = useState(false);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [checkoutSessionId, setCheckoutSessionId] = useState("");
  const [verificationError, setVerificationError] = useState("");
  const [verificationType, setVerificationType] = useState<"OTP" | "2FA">("OTP");
  const [isConverting, setIsConverting] = useState(false);
  const [otherServices, setOtherServices] = useState(false);
  // When the customer wants the order delivered (date + time); drives the delivery fee
  const [requestedDelivery, setRequestedDelivery] = useState("");
  const [deliverySettings, setDeliverySettings] = useState<DeliverySettings>(DEFAULT_DELIVERY_SETTINGS);

  useEffect(() => {
    deliverySettingsService.get().then(setDeliverySettings);
  }, []);
  const [method, setMethod] = useState<PaymentMethodOrEmpty>("");

  // Promo Code State
  const [promoCode, setPromoCode] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<any | null>(null);
  const [isValidatingPromo, setIsValidatingPromo] = useState(false);
  const [promoError, setPromoError] = useState("");
  const [availablePromos, setAvailablePromos] = useState<any[]>([]);
  const [selectedPromo, setSelectedPromo] = useState<any | null>(null);
  const [isLoadingPromos, setIsLoadingPromos] = useState(true);

  const handleApplyPromo = async (codeToApply?: string) => {
    const code = codeToApply || promoCode;
    if (!code.trim() || !cart?.id) return;

    setIsValidatingPromo(true);
    setPromoError("");
    try {
      const response = await promoService.calculateCart(cart.id, code);

      if (response.success) {
        setAppliedPromo(response.data);
        setPromoCode(code);
        toast.success(`Promo code applied! Saved ${response.data.savings.toLocaleString()} RWF`);
      } else {
        setPromoError(response.message || "Invalid promo code");
        toast.error(response.message || "Invalid promo code");
      }
    } catch (error: any) {
      const msg = error.response?.data?.message || "Failed to validate promo code";
      setPromoError(msg);
      toast.error(msg);
    } finally {
      setIsValidatingPromo(false);
    }
  };

  const removePromo = () => {
    setAppliedPromo(null);
    setPromoCode("");
    setPromoError("");
    setSelectedPromo(null);
  };

  // Fetch available promos
  useEffect(() => {
    const fetchAvailablePromos = async () => {
      try {
        const response = await promoService.getActivePromos();
        if (response.success) {
          setAvailablePromos(response.data);
        }
      } catch (error) {
        console.error("Failed to fetch promos:", error);
      } finally {
        setIsLoadingPromos(false);
      }
    };
    fetchAvailablePromos();
  }, []);

  // Fetch payment methods on component mount
  useEffect(() => {
    const fetchPaymentMethods = async () => {
      try {
        const response = await paymentMethodService.getActivePaymentMethods();
        if (response.data) {
          // Filter out bank transfer methods, and any the team member may not use
          const filteredMethods = response.data.filter((pm: PaymentMethodType) => {
            if (pm.name === "BANK_TRANSFER") return false;
            if (pm.name === "CASH") return canTeam(user, "wallet.pay");
            if (pm.name === "VOUCHER") return canTeam(user, "vouchers.use");
            return true;
          });
          setPaymentMethods(filteredMethods);
          // Set default payment method to first available (preferably CASH for prepaid)
          const methodOrder = ["MOBILE_MONEY", "CASH", "CARD", "VOUCHER"];
          const defaultMethod = methodOrder.find((name) =>
            filteredMethods.some((pm: PaymentMethodType) => pm.name === name)
          );
          if (defaultMethod) {
            const methodMap: Record<string, PaymentMethod> = {
              MOBILE_MONEY: "momo",
              CASH: "prepaid",
              CARD: "card",
              VOUCHER: "voucher",
            };
            setMethod(methodMap[defaultMethod]);
            const pm = filteredMethods.find((p: PaymentMethodType) => p.name === defaultMethod);
            if (pm) setSelectedPaymentMethodId(pm.id);
          }
        }
      } catch (error) {
        console.error("Error fetching payment methods:", error);
      } finally {
        setIsLoadingPaymentMethods(false);
      }
    };

    fetchPaymentMethods();
  }, [user]);

  useEffect(() => {
    if (isAuthenticated && user) {
      // Fetch wallet data
      const fetchWallet = async () => {
        try {
          await getMyWallet();
        } catch (error) {
          console.log("No wallet found or error fetching wallet");
        }
      };
      fetchWallet();

      const fullAddress = getUserFullAddress(user);

      setFormData((prev) => ({
        ...prev,
        fullName: user.name || "",
        phoneNumber: user.phone || "",
        momoPhoneNumber: user.phone || "",
        deliveryAddress: fullAddress,
        deliveryInstructions: "",
        location: null,
        hasSelectedLocationOnMap: false,
        useMapLocation: false,
      }));

      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const userCurrentLocation = {
              lat: position.coords.latitude,
              lng: position.coords.longitude,
            };
            setFormData((prev) => ({
              ...prev,
              location: userCurrentLocation,
              hasSelectedLocationOnMap: true,
              useMapLocation: true,
              deliveryAddress: "",
            }));
            setTempLocation(userCurrentLocation);
          },
          (error) => {
            console.error("Error getting location:", error);
            setTempLocation(null);
          }
        );
      }
    }
  }, [isAuthenticated, user, getMyWallet]);

  // Update wallet balance when wallet data changes
  useEffect(() => {
    if (wallet) {
      setWalletBalance(wallet.balance);
    }
  }, [wallet]);

  // Update selected payment method ID when payment method changes
  useEffect(() => {
    if (paymentMethods.length > 0 && method) {
      const nameMap: Record<string, string> = {
        prepaid: "CASH",
        momo: "MOBILE_MONEY",
        card: "CARD",
        voucher: "VOUCHER",
      };
      const target = paymentMethods.find((pm: PaymentMethodType) => pm.name === nameMap[method]);
      if (target) setSelectedPaymentMethodId(target.id);
    }
  }, [method, paymentMethods]);

  useEffect(() => {
    if (method === "voucher" && isAuthenticated) {
      const fetchVouchers = async () => {
        try {
          setIsLoadingVouchers(true);
          await getMyVouchers();
        } catch (error) {
          console.error("Error fetching vouchers:", error);
          setAvailableVouchers([]);
        } finally {
          setIsLoadingVouchers(false);
        }
      };
      fetchVouchers();

      // Fetch active loan sessions (PAN-based voucher card) from the new system
      const fetchLoanSessions = async () => {
        try {
          const res: any = await voucherService.getMyLoanSessions();
          const sessions = Array.isArray(res?.data) ? res.data : [];
          const usable = sessions.filter((s: any) =>
            (s.status === "ACTIVE" || s.status === "PARTIALLY_USED") &&
            s.unlockStatus === "UNLOCKED" &&
            ((s.approvedAmount ?? 0) - (s.amountUsed ?? 0)) > 0
          );
          setLoanSessions(usable);
        } catch (error) {
          console.error("Error fetching loan sessions:", error);
          setLoanSessions([]);
        }
      };
      fetchLoanSessions();
    } else if (method && method !== "voucher") {
      setAvailableVouchers([]);
      setLoanSessions([]);
      setIsLoadingVouchers(false);
    }
  }, [method, isAuthenticated, getMyVouchers]);

  // Check subscription benefits
  const cartWithRestaurant = cart as any;
  const hasActiveSubscription = cartWithRestaurant?.restaurant?.subscriptions?.some(
    (sub: any) => sub.status === 'ACTIVE' && sub.plan
  );
  const subscriptionPlan = hasActiveSubscription
    ? cartWithRestaurant?.restaurant?.subscriptions?.find((sub: any) => sub.status === 'ACTIVE')?.plan
    : null;

  const hasFreeDelivery = subscriptionPlan?.freeDelivery || false;
  const hasOtherServices = subscriptionPlan?.otherServices || false;

  // Preview of the backend rule (admin settings): the fee applies when the order
  // is below the free-delivery minimum OR delivery is sooner than allowed
  const deliveryFee = calculateDeliveryFee({
    orderAmount: appliedPromo ? appliedPromo.finalAmount : totalAmount,
    requestedDelivery: requestedDelivery ? new Date(requestedDelivery) : null,
    hasFreeDeliveryPlan: hasFreeDelivery,
    settings: deliverySettings,
  });
  const packagingFee = hasOtherServices ? 0 : (otherServices ? 15000 : 0);

  // Calculate totals based on promo response
  let subtotalAmount = totalAmount;
  let promoDiscount = 0;
  let finalTotal = totalAmount + deliveryFee + packagingFee;

  if (appliedPromo) {
    subtotalAmount = appliedPromo.originalAmount;
    promoDiscount = appliedPromo.discountAmount;
    finalTotal = appliedPromo.finalAmount + deliveryFee + packagingFee;
  }

  const summaryData = {
    totalItems,
    totalQuantity,
    subtotal: appliedPromo ? appliedPromo.originalAmount : totalAmount,
    discount: promoDiscount,
    deliveryFee,
    packagingFee,
    total: finalTotal,
  };

  useEffect(() => {
    if (method === "voucher" && (myVouchers || loanSessions.length > 0)) { // eslint-disable-line
      const validVouchers = (myVouchers || []).filter((voucher: any) =>
        voucher.status === "ACTIVE" &&
        voucher.remainingCredit > 0 &&
        (!voucher.expiryDate || new Date(voucher.expiryDate) > new Date())
      );

      const loanOptions = loanSessions.map((s: any) => ({
        ...s,
        id: `loan-${s.id}`,
        source: "LOAN",
        voucherCode: s.rrn,
        remainingCredit: (s.approvedAmount ?? 0) - (s.amountUsed ?? 0),
        loanLabel: `Loan ${s.rrn}`,
      }));

      const voucherOptions = validVouchers.map((v: any) => ({
        ...v,
        source: "VOUCHER",
        loanLabel: `Voucher ${v.voucherCode}`,
      }));

      console.log("Valid vouchers found:", validVouchers);
      console.log("Usable loan sessions found:", loanSessions);
      setAvailableVouchers([...loanOptions, ...voucherOptions]);
    } else if (method === "voucher") {
      setAvailableVouchers([]);
    }
  }, [myVouchers, loanSessions, method]);

  const handleInputChange = (field: string, value: string) => {
    if (field === "deliveryAddress" && value.trim()) {
      setFormData((prev) => ({
        ...prev,
        [field]: value,
        hasSelectedLocationOnMap: false,
        useMapLocation: false,
        location: null,
      }));
    } else {
      setFormData((prev) => ({ ...prev, [field]: value }));
    }

    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setTempLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (error) => {
          console.error("Error getting location:", error);
          if (user?.location) {
            setTempLocation(parseLocationString(user.location));
          }
        }
      );
    }
  };

  const handleSelectLocation = () => {
    setFormData((prev) => ({
      ...prev,
      location: tempLocation,
      hasSelectedLocationOnMap: true,
      useMapLocation: true,
      deliveryAddress: "",
    }));

    if (errors.deliveryAddress) {
      setErrors((prev) => ({ ...prev, deliveryAddress: "" }));
    }

    setIsLocationModalOpen(false);
  };

  const handleOpenLocationModal = () => {
    if (formData.location) {
      setTempLocation(formData.location);
    } else {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            setTempLocation({
              lat: position.coords.latitude,
              lng: position.coords.longitude,
            });
          },
          (error) => {
            console.error("Error getting location:", error);
          }
        );
      }
    }
    setIsLocationModalOpen(true);
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = "Full name is required";
    }
    if (!formData.phoneNumber.trim()) {
      newErrors.phoneNumber = "Phone number is required";
    }

    // MoMo phone validation
    if (method === "momo" && !formData.momoPhoneNumber.trim()) {
      newErrors.momoPhoneNumber = "Phone number is required for MoMo payment";
    }

    if (!formData.useMapLocation && !formData.deliveryAddress.trim()) {
      newErrors.deliveryAddress =
        "Please select location on map or enter address";
    }

    if (!requestedDelivery) {
      newErrors.requestedDelivery = "Choose when you want your order delivered";
    } else if (new Date(requestedDelivery).getTime() < Date.now() + MIN_DELIVERY_LEAD_MS - 60_000) {
      newErrors.requestedDelivery = "Delivery is at least 24 hours after you order: choose tomorrow or later";
    }


    // Voucher validation — accepts legacy voucher code OR loan session RRN
    if (method === "voucher") {
      if (!formData.voucherCode.trim() && !formData.loanSessionRrn.trim()) {
        newErrors.voucherCode = "Voucher or loan session is required";
      }
    }

    if (!cart?.id) {
      newErrors.cart = "No cart found. Please add items to cart first.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCheckout = async () => {
    if (!validateForm()) return;

    setIsSubmitting(true);

    try {
      if (!method) {
        setErrors({ submit: "Please select a payment method." });
        return;
      }

      const paymentMethodMap = {
        prepaid: "CASH" as const,
        momo: "MOBILE_MONEY" as const,
        card: "CARD" as const,
        voucher: "VOUCHER" as const,
      };

      // Validate prepaid balance
      if (method === "prepaid") {
        if (!wallet) {
          setErrors({ submit: "No prepaid wallet found. Please create one first.", submitLink: "/restaurant/wallet" });
          return;
        }
        if (walletBalance < finalTotal) {
          setErrors({ submit: `Insufficient prepaid balance. Available: ${walletBalance.toLocaleString()} RWF, Required: ${finalTotal.toLocaleString()} RWF. Please top up.`, submitLink: "/restaurant/deposits" });
          return;
        }
      }

      // Use the selected payment method ID (already updated by useEffect),
        // falling back to a direct lookup so the API always receives an ID
        const paymentMethodId =
          selectedPaymentMethodId ||
          paymentMethods.find(
            (pm: PaymentMethodType) => pm.name === paymentMethodMap[method as PaymentMethod]
          )?.id ||
          paymentMethods[0]?.id;

        if (!paymentMethodId) {
          setErrors({
            submit:
              "No active payment method found. Please contact the administrator.",
          });
          return;
        }

      const checkoutPayload: CheckoutRequest = {
        cartId: cart!.id,
        paymentMethodId: paymentMethodId,
        paymentMethod: paymentMethodMap[method as PaymentMethod],
        billingName: formData.fullName,
        billingEmail: method === "card" ? user?.email || "" : undefined,
        billingPhone:
          method === "momo" ? formData.momoPhoneNumber : formData.phoneNumber,
        billingAddress:
          formData.useMapLocation && formData.location
            ? `${formData.location.lat},${formData.location.lng}`
            : formData.deliveryAddress.trim(),
        notes: formData.deliveryInstructions,
        // Wanted delivery date & time (full timestamp, decides the delivery fee)
        deliveryDate: new Date(requestedDelivery).toISOString(),
        currency: "RWF",
        otherServices,
        verificationType: method === "voucher" ? verificationType : undefined,
      };



      if (method === "voucher") {
        if (formData.loanSessionRrn.trim()) {
          checkoutPayload.loanSessionRrn = formData.loanSessionRrn;
        } else {
          checkoutPayload.voucherCode = formData.voucherCode;
        }
      }

      if (appliedPromo) {
        checkoutPayload.promoCode = appliedPromo.promoCode.code;
      }

      const response = await checkoutService.createCheckout(checkoutPayload);

      if (response.success) {
        localStorage.setItem("selectedPaymentMethod", paymentMethodMap[method as PaymentMethod]);

        // Handle voucher verification requirement
        if (method === "voucher" && response.requiresVerification) {
          setCheckoutSessionId(response.checkoutSessionId || "");
          setVerificationType(response.verificationType || "OTP");
          setShowVerificationModal(true);
          return;
        }

        // Check payment provider and handle accordingly
        const responseData = response.data as any;
        const requiresRedirect = responseData?.requiresRedirect;
        const redirectUrl = responseData?.redirectUrl;
        const paymentProvider = responseData?.checkout?.paymentProvider;
        const orderId = responseData?.checkout?.id || "";

        if (requiresRedirect && redirectUrl && paymentProvider === "FLUTTERWAVE") {
          // Flutterwave requires redirect - show modal, then track the order
          // to confirmation so we can leave the payment page automatically.
          setPendingCheckoutOrderId(orderId);
          setFlutterwaveRedirectUrl(redirectUrl);
          setShowFlutterwaveInfo(true);
        } else if (paymentProvider === "PAYPACK") {
          // Paypack sends a USSD request to the phone - keep this page and
          // track the order until payment is confirmed.
          if (orderId) {
            setPendingCheckoutOrderId(orderId);
            setPendingCheckoutNotice(
              `A PayPack payment request has been sent to ${formData.momoPhoneNumber}. Please approve it on your phone. Your order is placed the moment payment is confirmed.`
            );
            setCheckoutStage("pending");
            setShowPendingCheckoutModal(true);
          } else {
            window.location.href = "/restaurant";
          }
        } else {
          window.location.href = "/restaurant";
        }
      } else {
        setErrors({
          submit: response.message || "Checkout failed. Please try again.",
        });
        setPaymentFailed(true);
      }
    } catch (error) {
      console.error("Checkout error:", error);
      setErrors({ submit: "An unexpected error occurred. Please try again." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFlutterwaveRedirect = () => {
    if (!flutterwaveRedirectUrl) return;
    if (pendingCheckoutOrderId) {
      try {
        localStorage.setItem(
          "fb_pending_checkout",
          JSON.stringify({
            orderId: pendingCheckoutOrderId,
            redirectUrl: flutterwaveRedirectUrl,
          })
        );
      } catch (e) {
        console.warn(e);
      }
      // Redirect the user to Flutterwave's hosted payment page. Once payment is
      // confirmed there, the order is placed automatically.
      window.location.href = flutterwaveRedirectUrl;
      return;
    }
    // No order id to track — fall back to the original redirect behavior.
    window.location.href = flutterwaveRedirectUrl;
  };

  // If the user was redirected to Flutterwave and comes back to this page,
  // resume tracking the payment until the order is confirmed.
  useEffect(() => {
    try {
      const raw = localStorage.getItem("fb_pending_checkout");
      if (!raw) return;
      const pending = JSON.parse(raw);
      if (pending?.orderId && !pendingCheckoutOrderId && !showPendingCheckoutModal) {
        setPendingCheckoutOrderId(pending.orderId);
        setPendingCheckoutNotice(
          "Resuming your card payment. Complete it on Flutterwave's page — your order is placed once payment is confirmed."
        );
        setCheckoutStage("pending");
        setShowPendingCheckoutModal(true);
      }
    } catch (e) {
      console.warn(e);
    }
  }, [pendingCheckoutOrderId, showPendingCheckoutModal]);

  const performCheckoutCheck = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!pendingCheckoutOrderId) return;
      if (checkoutCheckInFlight.current) return;
      checkoutCheckInFlight.current = true;
      const { silent = false } = options || {};
      if (!silent) setIsCheckingOrder(true);
      try {
        const res = await checkoutService.getCheckoutStatus(pendingCheckoutOrderId);
        const data = res?.data || {};
        if (data.paymentStatus === "COMPLETED") {
          try {
            localStorage.removeItem("fb_pending_checkout");
          } catch (e) {
            console.warn(e);
          }
          toast.success("Payment confirmed! Your order has been placed.");
          window.location.href = "/restaurant";
          return;
        }
        if (!silent && (data.paymentStatus === "FAILED" || data.paymentStatus === "CANCELLED")) {
          setPendingCheckoutNotice(
            "Payment was not completed. If you were charged, your order is safe and we will confirm it shortly."
          );
          toast.error("Payment not completed. Please check with support if you were charged.");
        } else if (!silent) {
          setPendingCheckoutNotice(
            data.message ||
              "Payment not confirmed yet. Please complete it on your phone or in the payment tab."
          );
        }
      } catch (err: any) {
        if (!silent) {
          const msg =
            err?.response?.data?.message ||
            "Could not check payment status. Please try again.";
          setPendingCheckoutNotice(msg);
          toast.error(msg);
        }
      } finally {
        checkoutCheckInFlight.current = false;
        if (!silent) setIsCheckingOrder(false);
      }
    },
    [pendingCheckoutOrderId]
  );

  // Auto-poll the order status while the user completes the payment.
  useEffect(() => {
    if (!showPendingCheckoutModal || checkoutStage !== "pending" || !pendingCheckoutOrderId) return;

    let attempts = 0;
    const intervalId = setInterval(() => {
      attempts += 1;
      if (attempts > 36) {
        clearInterval(intervalId);
        return;
      }
      performCheckoutCheck({ silent: true });
    }, 5000);

    return () => clearInterval(intervalId);
  }, [showPendingCheckoutModal, checkoutStage, pendingCheckoutOrderId, performCheckoutCheck]);

  const handleVerification = async (code: string, type: "OTP" | "2FA") => {
    if (!code.trim()) {
      setVerificationError("Please enter the verification code");
      return;
    }

    setIsVerifying(true);
    setVerificationError("");

    try {
      const response = await checkoutService.verifyVoucherOTP(
        code,
        checkoutSessionId
      );

      if (response.success) {
        setShowVerificationModal(false);
        window.location.href = "/restaurant";
      } else {
        setVerificationError(response.message || "Verification failed");
        throw new Error(response.message || "Verification failed");
      }
    } catch (error: any) {
      setVerificationError(error.message || "Verification failed. Please try again.");
      throw error;
    } finally {
      setIsVerifying(false);
    }
  };

  // Convert a selected loan session's remaining credit into the prepaid wallet.
  // The voucher is consumed (used once) and the wallet balance increases so the
  // order can be paid from the wallet instead. Falls back to the prepaid method.
  const handleConvertLoanToWallet = async (rrn: string) => {
    if (!rrn.trim()) return;
    setIsConverting(true);
    setVerificationError("");
    try {
      const res: any = await voucherService.convertLoanToWallet(rrn);
      toast.success(
        res?.message || "Voucher amount added to your prepaid wallet"
      );

      try {
        await getMyWallet();
      } catch {
        // wallet refresh is best-effort
      }

      // Clear the consumed loan; switch to prepaid so the user pays from wallet.
      handleInputChange("loanSessionRrn", "");
      handleInputChange("voucherCode", "");
      if (paymentMethods.some((pm: PaymentMethodType) => pm.name === "CASH")) {
        setMethod("prepaid");
      }

      // Refresh the loan session list (the consumed session is now FULLY_USED).
      try {
        const sessionsRes: any = await voucherService.getMyLoanSessions();
        const sessions = Array.isArray(sessionsRes?.data)
          ? sessionsRes.data
          : [];
        setLoanSessions(
          sessions.filter(
            (s: any) =>
              (s.status === "ACTIVE" || s.status === "PARTIALLY_USED") &&
              s.unlockStatus === "UNLOCKED" &&
              ((s.approvedAmount ?? 0) - (s.amountUsed ?? 0)) > 0
          )
        );
      } catch {
        // ignore — the list refreshes next time the voucher method is selected
      }
    } catch (error: any) {
      toast.error(
        error.response?.data?.message ||
          "Failed to move voucher amount to wallet"
      );
    } finally {
      setIsConverting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-100 flex items-center justify-center">
        <Spinner variant="ring" className="w-10 h-10" />
      </div>
    );
  }

  if (!cart || !cart.id || totalItems === 0) {
    window.location.href = "/restaurant";
    return null;
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="flex flex-col lg:flex-row items-stretch w-full bg-white rounded-md shadow-sm">
        {/* Left side: Order Summary */}
        <div className="w-full lg:w-1/3 p-6 lg:p-8 bg-gray-50">
          <h2 className="text-[16px] font-medium text-black mb-4">
            Order Summary
          </h2>

          <div className="space-y-3 text-[14px]">
            <div className="flex justify-between text-gray-900">
              <span>Items ({summaryData.totalItems})</span>
              <span>Qty: {summaryData.totalQuantity}</span>
            </div>
            <div className="flex justify-between text-gray-900">
              <span>Subtotal</span>
              <span>Rwf {summaryData.subtotal.toLocaleString()}</span>
            </div>
            {packagingFee > 0 && (
              <div className="flex justify-between text-gray-900">
                <span>Other services</span>
                <span>Rwf {packagingFee.toLocaleString()}</span>
              </div>
            )}

            {deliveryFee > 0 ? (
              <div className="flex justify-between text-gray-900">
                <span>Delivery</span>
                <span>Rwf {deliveryFee.toLocaleString()}</span>
              </div>
            ) : (
              requestedDelivery && (
                <div className="flex justify-between text-green-700">
                  <span>Delivery</span>
                  <span className="font-medium">Free</span>
                </div>
              )
            )}

            {/* Promo Discount Row */}
            {summaryData.discount > 0 && (
              <div className="flex justify-between text-green-600 font-medium">
                <span className="flex items-center gap-1">
                  <Tag className="h-3 w-3" />
                  Discount
                </span>
                <span>- Rwf {summaryData.discount.toLocaleString()}</span>
              </div>
            )}

            <div className="border-t pt-3 space-y-4">
              {/* Promo Code Section */}
              {!isLoadingPromos && availablePromos.length > 0 && (
                !appliedPromo ? (
                  !selectedPromo ? (
                    <div className="space-y-2">
                      <label className="text-[12px] font-medium text-gray-700">Select Promo Code</label>
                      <select
                        value=""
                        onChange={(e) => {
                          const promo = availablePromos.find(p => p.id === e.target.value);
                          setSelectedPromo(promo);
                        }}
                        className="w-full h-8 border border-gray-300 text-[12px] focus:border-green-500 focus:outline-none"
                      >
                        <option value="">Choose a promo code</option>
                        {availablePromos.map((promo) => (
                          <option key={promo.id} value={promo.id}>
                            {promo.code} - {promo.discountValue}% OFF
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="bg-green-50 border border-green-200 rounded p-3">
                        <div className="flex justify-between items-start mb-2">
                          <h4 className="text-[14px] font-bold text-green-800">{selectedPromo.code}</h4>
                          <span className="text-[12px] bg-green-100 text-green-800 px-2 py-1 rounded">
                            {selectedPromo.discountValue}% OFF
                          </span>
                        </div>
                        <p className="text-[12px] text-green-700 mb-2">{selectedPromo.description}</p>
                        <div className="text-[14px] text-green-600 space-y-1">
                          <p>• Min order: {selectedPromo.minOrderAmount} RWF</p>
                          <p>• Min items: {selectedPromo.minItemQuantity}</p>
                          <p>• Expires: {new Date(selectedPromo.expiryDate).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          onClick={() => {
                            setPromoCode(selectedPromo.code);
                            handleApplyPromo(selectedPromo.code);
                          }}
                          disabled={isValidatingPromo}
                          className="flex-1 h-8 text-[11px] bg-green-600 hover:bg-green-700 font-bold"
                        >
                          {isValidatingPromo ? <Loader2 className="h-3 w-3 animate-spin" /> : "Apply"}
                        </Button>
                        <Button
                          onClick={() => setSelectedPromo(null)}
                          variant="outline"
                          className="h-8 px-3 text-[11px]"
                        >
                          Back
                        </Button>
                      </div>
                    </div>
                  )
                ) : (
                  <div className="bg-green-50 border border-green-200 rounded p-2 flex items-center justify-between animate-in zoom-in-95 duration-200">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                      <div className="flex flex-col">
                        <span className="text-[14px] font-bold text-green-800">{appliedPromo.promoCode.code}</span>
                        <span className="text-[12px] text-green-600">Saved Rwf {summaryData.discount.toLocaleString()}</span>
                      </div>
                    </div>
                    <button
                      onClick={removePromo}
                      className="p-1 hover:bg-green-100 rounded text-green-700 transition-colors"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )
              )}

              <div className="flex justify-between font-bold text-[16px] text-gray-900 pt-1">
                <span>Total</span>
                <span>Rwf {summaryData.total.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="hidden lg:block w-[.5px] bg-gray-300" />

        <div className="w-full lg:w-2/3 p-6 lg:p-8">
          {errors.submit && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm mb-4">
              <p className="font-medium">{errors.submit}</p>
              {errors.submitLink && (
                <Link
                  href={errors.submitLink}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  {errors.submitLink === "/restaurant/wallet" ? "Create Wallet" : "Top Up Balance"}
                </Link>
              )}
              {paymentFailed && (
                <button
                  type="button"
                  onClick={() => { window.location.href = "/restaurant/orders"; }}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                >
                  View Order & Retry Payment
                </button>
              )}
            </div>
          )}

          {errors.cart && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm mb-4">
              {errors.cart}
            </div>
          )}
          <div>
            <h2 className="text-[18px] font-bold text-gray-900 mb-4">
              Checkout
            </h2>
            <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
              <div className="relative">
                <User className="absolute left-3 top-3 h-4 w-4 text-gray-900" />
                <input
                  type="text"
                  value={formData.fullName}
                  readOnly
                  className="w-full pl-10 h-10 border text-gray-900 focus:border-green-500 focus:ring-green-500 focus:ring-1 focus:outline-none rounded-none text-[14px] border-gray-300 "
                  disabled={isSubmitting}
                />
              </div>

              <div className="space-y-2">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <MapPin className="absolute left-3 top-3 h-4 w-4 text-gray-900" />
                    <input
                      type="text"
                      placeholder={
                        formData.hasSelectedLocationOnMap
                          ? "Location selected on map"
                          : "Type your delivery address"
                      }
                      value={
                        formData.useMapLocation ? "" : formData.deliveryAddress
                      }
                      onChange={(e) =>
                        handleInputChange("deliveryAddress", e.target.value)
                      }
                      className={`w-full pl-10 h-10 border text-gray-900 focus:border-green-500 focus:ring-green-500 focus:ring-1 focus:outline-none rounded-none text-[14px] ${errors.deliveryAddress
                        ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                        : "border-gray-300"
                        } ${formData.hasSelectedLocationOnMap ? "bg-green-50" : ""
                        }`}
                      disabled={isSubmitting}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenLocationModal}
                    className="h-10 px-3 border border-gray-300 hover:border-green-500 text-gray-900 hover:text-green-600 text-[13px] font-medium transition-colors cursor-pointer flex items-center gap-1"
                    disabled={isSubmitting}
                  >
                    <MapPin className="h-3 w-3" />
                    {formData.hasSelectedLocationOnMap ? "Update" : "Pin"}
                  </button>
                </div>
                {errors.deliveryAddress && (
                  <p className="text-red-600 text-xs mt-1">
                    {errors.deliveryAddress}
                  </p>
                )}

                {formData.hasSelectedLocationOnMap && (
                  <p className="text-green-600 text-xs flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    Location pinned on map
                  </p>
                )}
              </div>

              <div className="relative">
                <textarea
                  placeholder="Delivery Instructions (Optional)"
                  value={formData.deliveryInstructions}
                  onChange={(e) =>
                    handleInputChange("deliveryInstructions", e.target.value)
                  }
                  rows={1}
                  className="w-full pl-10 pt-3 pb-3 border border-gray-300 text-gray-900 focus:border-green-500 focus:ring-green-500 focus:ring-1 focus:outline-none rounded-none text-[13px] resize-none"
                  disabled={isSubmitting}
                />
              </div>

              {/* Wanted delivery date & time — decides the delivery fee */}
              <div>
                <label className="block text-[12px] text-gray-700 mb-1">
                  When do you want it delivered? *
                </label>
                <div className="relative">
                  <Clock className="absolute left-3 top-3 h-4 w-4 text-gray-500 pointer-events-none" />
                  <input
                    type="datetime-local"
                    value={requestedDelivery}
                    min={toDateTimeLocal(new Date(Date.now() + MIN_DELIVERY_LEAD_MS))}
                    onChange={(e) => {
                      setRequestedDelivery(e.target.value);
                      if (errors.requestedDelivery) {
                        setErrors((prev) => ({ ...prev, requestedDelivery: "" }));
                      }
                    }}
                    className={`w-full h-10 pl-10 pr-3 border text-gray-900 focus:border-green-500 focus:ring-green-500 focus:ring-1 focus:outline-none rounded-none text-[13px] ${
                      errors.requestedDelivery ? "border-red-500" : "border-gray-300"
                    }`}
                    disabled={isSubmitting}
                  />
                </div>
                {errors.requestedDelivery ? (
                  <p className="text-red-600 text-xs mt-1">{errors.requestedDelivery}</p>
                ) : (
                  <p className="text-[11px] text-gray-500 mt-1">
                    {hasFreeDelivery
                      ? "Your subscription includes free delivery."
                      : freeDeliveryHint(deliverySettings)}
                  </p>
                )}
              </div>

              {/* Other Services and Payment Method Section */}
              <div className="flex gap-6">
                {/* Other Services Section */}
                <div className="flex-1">
                  {hasOtherServices ? (
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id="otherServices"
                          checked={true}
                          disabled={true}
                          className="h-4 w-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                        />
                        <label
                          htmlFor="otherServices"
                          className="text-sm text-gray-700"
                        >
                          <span className="line-through text-gray-400">
                            Add other services: +15,000F
                          </span>
                        </label>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id="otherServices"
                          checked={otherServices}
                          onChange={(e) => setOtherServices(e.target.checked)}
                          className="h-4 w-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                          disabled={isSubmitting}
                        />
                        <label
                          htmlFor="otherServices"
                          className="text-sm text-gray-700"
                        >
                          Add other services: +15,000F
                        </label>
                      </div>
                      <div className="ml-6 text-xs text-gray-600">
                        <div>- Packaging per item</div>
                        <div>- Labeling stickers</div>
                        <div>- Cutting (meat preparation)</div>
                        <div>- Extra cleaning</div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Payment Method Section */}
                <div className="flex-1">
                  <div>
                    <label className="text-[14px] font-medium text-gray-900 mb-2 block">
                      Payment Method
                    </label>
                    {isLoadingPaymentMethods ? (
                      <div className="h-10 flex items-center">
                        <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
                      </div>
                    ) : paymentMethods.length === 0 ? (
                      <p className="text-xs text-red-600 border border-red-200 bg-red-50 rounded px-3 py-2">
                        Something went wrong.
                      </p>
                    ) : (
                      <Select
                        value={method}
                        onValueChange={(value: string) => setMethod(value as PaymentMethod)}
                        disabled={isSubmitting}
                      >
                        <SelectTrigger className={`w-full h-10 ${
                          method === "prepaid" ? "text-blue-600" :
                          method === "momo" ? "text-green-600" :
                          method === "card" ? "text-purple-600" :
                          method === "voucher" ? "text-orange-600" : ""
                        }`}>
                          <SelectValue placeholder="Select payment method" />
                        </SelectTrigger>
                        <SelectContent>
                          {paymentMethods.some((pm) => pm.name === "CASH") && (
                            <SelectItem value="prepaid">
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                Prepaid
                              </span>
                            </SelectItem>
                          )}
                          {paymentMethods.some((pm) => pm.name === "MOBILE_MONEY") && (
                            <SelectItem value="momo">
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                MoMo
                              </span>
                            </SelectItem>
                          )}
                          {paymentMethods.some((pm) => pm.name === "CARD") && (
                            <SelectItem value="card">
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                                Card
                              </span>
                            </SelectItem>
                          )}
                          {paymentMethods.some((pm) => pm.name === "VOUCHER") && (
                            <SelectItem value="voucher">
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                                Voucher
                              </span>
                            </SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                </div>
              </div>

              {/* Prepaid Balance Display */}
              {method === "prepaid" && (
                <div className="mt-3 p-3 bg-gray-50 rounded border">
                  {!wallet ? (
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium text-gray-800">No prepaid wallet found</p>
                        <p className="text-xs text-gray-500 mt-0.5">Create a wallet to use prepaid payments.</p>
                      </div>
                      <Link
                        href="/restaurant/wallet"
                        className="shrink-0 inline-flex items-center px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded transition-colors"
                      >
                        Create Wallet
                      </Link>
                    </div>
                  ) : walletBalance < finalTotal ? (
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-gray-700">Balance:</span>
                          <span className="text-xs font-medium text-gray-900 ml-2">{walletBalance.toLocaleString()} RWF</span>
                        </div>
                        <p className="text-xs text-red-600 mt-0.5">
                          Need {(finalTotal - walletBalance).toLocaleString()} RWF more to proceed.
                        </p>
                      </div>
                      <Link
                        href="/restaurant/deposits"
                        className="shrink-0 inline-flex items-center px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded transition-colors"
                      >
                        Top Up
                      </Link>
                    </div>
                  ) : (
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-700">Available Balance:</span>
                      <span className="text-xs font-medium text-green-600">{walletBalance.toLocaleString()} RWF</span>
                    </div>
                  )}
                </div>
              )}

              {method === "momo" && (
                <div className="space-y-2 mt-3">
                  <label className="flex items-center text-sm font-medium text-gray-700">
                    Phone Number
                  </label>

                  <div className="relative">
                    <Phone className="absolute left-3 top-3 h-4 w-4 text-gray-900" />
                    <input
                      type="tel"
                      placeholder="250788123456"
                      value={formData.momoPhoneNumber}
                      onChange={(e) =>
                        handleInputChange("momoPhoneNumber", e.target.value)
                      }
                      className={`w-full pl-10 h-10 border text-gray-900 focus:border-green-500 focus:ring-green-500 focus:ring-1 focus:outline-none text-[14px] ${errors.momoPhoneNumber
                        ? "border-red-500"
                        : "border-gray-300"
                        }`}
                      disabled={isSubmitting}
                    />
                  </div>
                  {errors.momoPhoneNumber && (
                    <p className="text-red-600 text-xs">
                      {errors.momoPhoneNumber}
                    </p>
                  )}
                </div>
              )}



              {method === "voucher" && (
                <div className="space-y-3 mt-3">
                  {/* Verification Method Selector */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">
                      Verification Method
                    </label>
                    <Select
                      value={verificationType}
                      onValueChange={(value: "OTP" | "2FA") => setVerificationType(value)}
                      disabled={isSubmitting}
                    >
                      <SelectTrigger className="w-full h-10 text-[14px]">
                        <SelectValue placeholder="Select verification method" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="OTP">
                          <span className="flex items-center gap-2">
                            <Phone className="h-3 w-3" />
                            SMS Verification (OTP)
                          </span>
                        </SelectItem>
                        <SelectItem value="2FA">
                          <span className="flex items-center gap-2">
                            <CheckCircle2 className="h-3 w-3" />
                            Authenticator App (2FA)
                          </span>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-gray-500">
                      {verificationType === "OTP" 
                        ? "A code will be sent to your phone number"
                        : "Use your authenticator app to verify"}
                    </p>
                  </div>

                  {isLoadingVouchers ? (
                    <Loader2 className="h-6 w-6 animate-spin mx-auto text-green-600" />
                  ) : availableVouchers.length > 0 ? (
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">
                        Select Voucher / Loan
                      </label>
                      <Select
                        value={
                          formData.loanSessionRrn || formData.voucherCode
                        }
                        onValueChange={(value) => {
                          const selected = availableVouchers.find(
                            (v) => v.voucherCode === value
                          );
                          if (selected?.source === "LOAN") {
                            handleInputChange("voucherCode", "");
                            handleInputChange("loanSessionRrn", value);
                          } else {
                            handleInputChange("loanSessionRrn", "");
                            handleInputChange("voucherCode", value);
                          }
                        }}
                        disabled={isSubmitting}
                      >
                        <SelectTrigger
                          className={`w-full h-10 text-[14px] ${errors.voucherCode
                            ? "border-red-500"
                            : "border-gray-300"
                            }`}
                        >
                          <SelectValue placeholder="Select a voucher or loan" />
                        </SelectTrigger>
                        <SelectContent>
                          {availableVouchers.map((voucher) => (
                            <SelectItem
                              key={voucher.id}
                              value={voucher.voucherCode}
                            >
                              <span className="block sm:hidden">
                                {voucher.source === "LOAN"
                                  ? `Loan ${voucher.voucherCode}`
                                  : voucher.voucherCode}{" "}
                                - {voucher.remainingCredit.toLocaleString()} RWF
                              </span>
                              <span className="hidden sm:block">
                                {voucher.source === "LOAN"
                                  ? `Loan ${voucher.voucherCode}`
                                  : voucher.voucherCode}{" "}
                                - {voucher.remainingCredit.toLocaleString()} RWF available
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {errors.voucherCode && (
                        <p className="text-red-600 text-xs">
                          {errors.voucherCode}
                        </p>
                      )}
                      {(() => {
                        const selected = formData.loanSessionRrn || formData.voucherCode
                          ? availableVouchers.find(
                              (v) =>
                                v.voucherCode ===
                                (formData.loanSessionRrn || formData.voucherCode)
                            )
                          : null;
                        // A voucher/loan can never cover PART of an order. When
                        // the selected item's credit is below the order total:
                        //  - a LOAN can be converted: its remaining value is
                        //    moved into the prepaid wallet (voucher consumed) so
                        //    the order can be paid from the wallet instead.
                        //  - a regular VOUCHER must simply not be used for this
                        //    order.
                        if (selected && selected.remainingCredit < finalTotal) {
                          if (selected.source === "LOAN") {
                            return (
                              <div className="rounded-md border border-blue-200 bg-blue-50 p-3 space-y-2">
                                <p className="text-xs text-blue-800 flex items-start gap-1">
                                  <Info className="h-3 w-3 mt-0.5 shrink-0" />
                                  This loan has{" "}
                                  {selected.remainingCredit.toLocaleString()} RWF but your order
                                  total is {finalTotal.toLocaleString()} RWF. A voucher can&rsquo;t
                                  pay for part of an order. Move this loan credit to your prepaid
                                  wallet to consume the voucher loan, then top up the wallet if
                                  needed and return here to complete your order payment.
                                </p>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleConvertLoanToWallet(selected.voucherCode)
                                  }
                                  disabled={isConverting}
                                  className="w-full h-9 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-medium rounded transition-colors flex items-center justify-center gap-2"
                                >
                                  {isConverting ? (
                                    <>
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                      Moving to wallet...
                                    </>
                                  ) : (
                                    <>
                                      Move {selected.remainingCredit.toLocaleString()} RWF to
                                      prepaid wallet (uses this voucher)
                                    </>
                                  )}
                                </button>
                                <p className="text-[10px] text-blue-500">
                                  After moving, pay for this order from your prepaid wallet (top up
                                  the wallet first if it&rsquo;s still short).
                                </p>
                              </div>
                            );
                          }
                          return (
                            <div className="rounded-md border border-red-200 bg-red-50 p-3">
                              <p className="text-xs text-red-700 flex items-start gap-1">
                                <Info className="h-3 w-3 mt-0.5 shrink-0" />
                                This voucher has{" "}
                                {selected.remainingCredit.toLocaleString()} RWF, which is less than
                                the order total of {finalTotal.toLocaleString()} RWF. A voucher
                                can&rsquo;t pay for part of an order — please choose another
                                payment method.
                              </p>
                            </div>
                          );
                        }
                        return null;
                      })()}
                    </div>
                  ) : (
                    <div className="text-center py-4 border border-gray-200 rounded-lg bg-gray-50">
                      <p className="text-xs text-gray-600 mb-3">
                        You don&rsquo;t have any active vouchers or approved loans
                      </p>
                      <Link
                        href="/restaurant/vouchers"
                        className="inline-flex items-center px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-xs font-medium rounded-md transition-colors"
                      >
                        Apply for Voucher
                      </Link>
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={handleCheckout}
                disabled={isSubmitting || summaryData.totalItems === 0}
                className="w-full h-10 bg-green-700 hover:bg-green-800 text-white text-[14px] font-medium cursor-pointer disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {isSubmitting ? "Please wait..." : `Checkout`}
              </button>
            </form>

            {isLocationModalOpen && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-md w-full max-w-4xl h-[80vh] flex flex-col">
                  <div className="flex items-center justify-between p-4 border-b border-gray-200">
                    <h3 className="text-[16px] font-medium text-gray-900 flex items-center gap-2">
                      <MapPin className="h-4 w-4" />
                      Select Your Delivery Location
                    </h3>
                    <button
                      onClick={() => setIsLocationModalOpen(false)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="flex-1 flex flex-col p-4 gap-4">
                    <div className="flex gap-2">
                      <button
                        onClick={getCurrentLocation}
                        className="h-8 px-3 border border-gray-300 hover:border-green-500 text-gray-900 hover:text-green-600 text-[13px] font-medium transition-colors cursor-pointer flex items-center gap-2"
                      >
                        <Navigation className="h-3 w-3" />
                        Use Current Location
                      </button>
                      <div className="flex-1 text-[13px] text-gray-600 flex items-center">
                        Click on the map to set your exact delivery location
                      </div>
                    </div>

                    <MapComponent
                      tempLocation={tempLocation}
                      onLocationSelect={(location) => setTempLocation(location)}
                    />

                    <div className="flex justify-between items-center pt-2 border-t border-gray-200">
                      <div className="text-[13px] text-gray-600">
                        Selected: {tempLocation?.lat?.toFixed(6) ?? ""},{" "}
                        {tempLocation?.lng?.toFixed(6) ?? ""}
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setIsLocationModalOpen(false)}
                          className="h-8 px-4 border border-gray-300 hover:border-gray-400 text-gray-900 text-[13px] font-medium transition-colors cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handleSelectLocation}
                          className="h-8 px-4 bg-green-700 hover:bg-green-800 text-white text-[13px] font-medium transition-colors cursor-pointer"
                        >
                          Confirm Location
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Flutterwave Redirect Modal */}
      {showFlutterwaveInfo && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-md w-full max-w-md flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h3 className="text-[16px] font-medium text-gray-900 flex items-center gap-2">
                <Info className="h-4 w-4 text-green-500" />
                Complete Payment
              </h3>
              <button
                onClick={() => setShowFlutterwaveInfo(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-4 space-y-4">
              <p className="text-xs text-gray-700">
                Here is how the card payment works:
              </p>
              <ol className="text-xs text-gray-700 space-y-2 list-decimal list-inside">
                <li>Click <span className="font-medium">Continue</span> below.</li>
                <li>
                  You'll be taken to <span className="font-medium">Flutterwave's secure page</span>{" "}
                  to enter your card details and complete the payment.
                </li>
                <li>
                  As soon as payment is confirmed, your order is placed
                  automatically.
                </li>
              </ol>

              {flutterwaveRedirectUrl && (
                <div className="rounded bg-gray-50 border border-gray-200 p-2">
                  <p className="text-[11px] uppercase tracking-wide text-gray-500 mb-1">
                    Payment page link
                  </p>
                  <p className="text-xs text-gray-700 break-all font-mono">
                    {flutterwaveRedirectUrl}
                  </p>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => setShowFlutterwaveInfo(false)}
                  className="flex-1 h-10 border border-gray-300 hover:border-gray-400 text-gray-900 text-[14px] font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleFlutterwaveRedirect}
                  className="flex-1 h-10 bg-green-600 hover:bg-green-700 text-white text-[14px] font-medium cursor-pointer flex items-center justify-center gap-2"
                >
                  <ExternalLink className="h-4 w-4" />
                  Continue
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Payment Tracking Modal — shown while the payment is being confirmed */}
      {showPendingCheckoutModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-md w-full max-w-md flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h3 className="text-[16px] font-medium text-gray-900 flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-green-500" />
                Confirming Payment
              </h3>
              <button
                onClick={() => {
                  try {
                    localStorage.removeItem("fb_pending_checkout");
                  } catch (e) {
                    console.warn(e);
                  }
                  setShowPendingCheckoutModal(false);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-4 space-y-4">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <Smartphone className="h-5 w-5 text-green-600 mt-0.5 shrink-0" />
                  <p className="text-xs text-green-800">{pendingCheckoutNotice}</p>
                </div>
                {checkoutStage === "pending" && (
                  <p className="flex items-center gap-1.5 mt-2 text-xs text-green-700">
                    <RefreshCcw className="h-3 w-3 animate-spin" />
                    Checking automatically every 5 seconds. You'll be taken to your orders page the
                    moment payment is confirmed.
                  </p>
                )}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowPendingCheckoutModal(false);
                    setCheckoutStage(null);
                  }}
                  disabled={isCheckingOrder}
                  className="flex-1 h-10 border border-gray-300 hover:border-gray-400 text-gray-900 text-[14px] font-medium cursor-pointer disabled:opacity-50"
                >
                  Close
                </button>
                <button
                  onClick={() => performCheckoutCheck({ silent: false })}
                  disabled={isCheckingOrder}
                  className="flex-1 h-10 bg-green-600 hover:bg-green-700 text-white text-[14px] font-medium cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isCheckingOrder ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  {isCheckingOrder ? "Checking..." : "I've Paid — Check Status"}
                </button>
              </div>

              <a
                href="/restaurant/orders"
                className="block text-center text-xs text-blue-600 hover:text-blue-700"
              >
                View my orders
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Verification Modal */}
      <VerificationModal
        isOpen={showVerificationModal}
        onClose={() => setShowVerificationModal(false)}
        onVerify={handleVerification}
        isVerifying={isVerifying}
        error={verificationError}
        userPhone={user?.phone}
      />
    </div>
  );
}
