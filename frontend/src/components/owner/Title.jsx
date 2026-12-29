const Title = ({ title, subTitle }) => (
  <>
    <h1 className="font-medium text-3xl">{title}</h1>
    <p className="text-sm md:text-base text-gray-500/90 mt-2 max-w-2xl">{subTitle}</p>
  </>
);

export default Title;
