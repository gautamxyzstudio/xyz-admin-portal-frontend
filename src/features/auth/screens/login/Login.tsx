/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import Asrto from "../../../../assets/images/curved.webp";
import logo from "../../../../assets/images/logo-ct.webp";
import Insta from "../../../../assets/images/instagram.svg";
import Facebook from "../../../../assets/images/facebook.svg";
import LinkedIn from "../../../../assets/images/linkedin.svg";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { useLoadingWrapper } from "../../../../wrappers/loadingWrapper/LoadingWrapper.context";
import FormTextInput from "../../../../shared/components/formInput/FormInput";
import PasswordInput from "../../../../shared/components/PasswordInput/PasswordInput";
import { Controller, useForm } from "react-hook-form";
import { useLazyUserDetailsQuery, useLoginMutation } from "../../authApi";
import backGroundImage from "../../../../assets/images/bgImage.webp";
import CustomButton from "../../../../components/CustomButton/CustomButton";

interface LoginValues {
  identifier: string;
  password: string;
}

const LoginPage = () => {
  const { setIsLoading } = useLoadingWrapper();
  const navigation = useNavigate();
  const location = useLocation();
  // Return to the page the user originally opened (e.g. a task link from an email)
  const fromPath = (location.state as { from?: string } | null)?.from;
  const redirectTo =
    fromPath && fromPath.startsWith("/") && !fromPath.startsWith("//")
      ? fromPath
      : "/";
  const [login] = useLoginMutation();
  const [getUserDetails] = useLazyUserDetailsQuery();
  const [showPassword, setShowPassword] = useState(false);
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    defaultValues: {
      identifier: "",
      password: "",
    },
  });

  const handleLogin = async (values: LoginValues): Promise<void> => {
    try {
      setIsLoading(true);
      const response = await login({
        identifier: values.identifier.trim(),
        password: values.password,
      }).unwrap();
      // console.log(response.user, "user login response");
      if (response && response.user.user_type !== "Admin") {
        const userDetailsResponse = await getUserDetails({
          id: response?.user?.id,
        }).unwrap();
        if (userDetailsResponse) {
          navigation(redirectTo);
        }
      } else {
        navigation(redirectTo);
      }
    } catch (error) {
      console.error(error);
      toast.error("Invalid Employee ID/email/username or password.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="w-full"
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        backgroundImage: `url(${backGroundImage})`,
        backgroundPosition: "center",
        backgroundSize: "cover",
        overflowX: "hidden",
      }}
    >
      <div className="flex flex-row max-w-5xl w-full justify-center items-center mx-auto rounded-lg overflow-hidden">
        <img
          src={Asrto}
          alt="Background"
          className="hidden md:block object-cover h-full w-1/2 rounded-t-lg md:rounded-l-lg md:rounded-tr-none"
        />
        <div className="md:p-8.5 bg-white w-1/2 h-full flex flex-col">
          <img src={logo} className=" w-[65%] mb-6 object-cover" alt="Logo" />
          <h2 className="text-gray-800 font-bold text-2xl md:text-3xl">
            Log in to your Account
          </h2>
          <span className="text-orange-500 mt-8">
            Welcome back! Please login
          </span>
          <div className="flex flex-col gap-6 my-4">
            <Controller
              control={control}
              rules={{
                required: "Employee ID, email or username is required",
                validate: (value) =>
                  value.trim().length > 0 ||
                  "Employee ID, email or username is required",
              }}
              name="identifier"
              render={({ field }) => (
                <FormTextInput
                  label="Employee ID, Email or Username"
                  type="text"
                  value={field.value}
                  onChange={field.onChange}
                  errorMessage={(errors as any).identifier?.message}
                />
              )}
            />
            <div>
              <Controller
                control={control}
                name="password"
                rules={{
                  required: "Password is required",
                }}
                render={({ field }) => (
                  <PasswordInput
                    showPassword={showPassword}
                    handleClickShowPassword={() =>
                      setShowPassword(!showPassword)
                    }
                    value={field.value}
                    errorMessage={errors.password?.message}
                    onChange={field.onChange}
                  />
                )}
              />

              {/* Forgot Password */}
              <div className="flex justify-end mt-2">
                <Link
                  to="/forgot-password"
                  className="text-sm text-orange-500 hover:text-orange-600 hover:underline transition-colors"
                >
                  Forgot Password?
                </Link>
              </div>
            </div>
          </div>
          <div className="mt-6 w-full">
            <CustomButton
              label="Login"
              customStyles="w-full py-3!"
              type="submit"
              onClick={handleSubmit(handleLogin)}
            />
          </div>
          <div className="flex items-center w-full mt-6">
            {/* Left Gradient Line */}
            <div className="flex-1 h-0.5 bg-linear-to-r from-transparent to-primary" />

            <div className="px-2 bg-white items-center flex space-x-4">
              <Link
                to="https://www.instagram.com/xyzdotstudio/"
                target="_blank"
              >
                <img src={Insta} alt="Instagram" className="w-5 h-5" />
              </Link>
              <Link to="https://www.facebook.com/xyzdotstudio/" target="_blank">
                <img src={Facebook} alt="Facebook" className="w-5 h-5" />
              </Link>
              <Link
                to="https://www.linkedin.com/company/xyzdotstudio"
                target="_blank"
              >
                <img src={LinkedIn} alt="LinkedIn" className="w-5 h-5" />
              </Link>
            </div>

            {/* Right Gradient Line */}
            <div className="flex-1 h-0.5 bg-linear-to-l from-transparent to-primary" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
